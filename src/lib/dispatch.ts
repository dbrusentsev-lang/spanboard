import { ENGINEERS, regionOfSite, siteById, sitesFor, SITES, CUSTOMERS, engineerById, customerById } from "@/lib/catalog"
import {
  addDays,
  atMoscow,
  endOfNthBusinessDay,
  formatDay,
  formatTime,
  formatWhen,
  hoursLabel,
  isWeekend,
  moscowMidnight,
  moscowParts,
  roundUpToHalfHour,
  sameMoscowDay,
  slaDeadline,
  startOfMonday,
} from "@/lib/time"
import type { Job, JobKind, Priority, RegionId, Skill } from "@/lib/types"
import { SKILL_LABEL } from "@/lib/types"

export interface TimeWindow {
  start: Date
  end: Date
}

export interface Draft {
  title: string
  customerId: string | null
  siteId: string | null
  region: RegionId | null
  skills: Skill[]
  priority: Priority
  kind: JobKind
  durationMin: number
  window: TimeWindow | null
  readings: string[]
}

export interface Recommendation {
  engineerId: string
  start: Date
  end: Date
  score: number
  reasons: string[]
  warnings: string[]
  late: boolean
}

export interface Move {
  jobId: string
  fromEngineerId: string
  toEngineerId: string
  start: string
  end: string
  why: string
}

const SKILL_PATTERNS: { skill: Skill; re: RegExp }[] = [
  {
    skill: "storage",
    re: /\b(raid|sas|sata|ssd|hdd|disks?|drives?|shelf|array|lun|san|nas|rebuild|cache battery)\b/i,
  },
  { skill: "power", re: /\b(psus?|power supply|ups|pdu|batter(?:y|ies)|power feed)\b/i },
  {
    skill: "network",
    re: /\b(switch(?:es)?|vlan|uplink|nics?|firewall|routing|fiber|sfp|flap(?:ping)?|cross-connect|optic)\b/i,
  },
  {
    skill: "virtualization",
    re: /\b(vmware|esxi|hypervisor|vms?\b|virtual|proxmox|hyper-v|cluster)\b/i,
  },
  {
    skill: "os",
    re: /\b(windows|linux|kernel|patch(?:ing)?|blue screen|bsod|active directory|domain controller|queue)\b/i,
  },
  {
    skill: "hardware",
    re: /\b(dimm|memory|ecc|motherboard|fans?|fan tray|chassis|cpu|post|rma|thermal|servers?|hosts?)\b/i,
  },
]

const TITLE_RULES: { re: RegExp; title: string }[] = [
  { re: /will not post|won't post|not posting/i, title: "Server will not POST" },
  { re: /predictive|sas drive|two drives|drive failure/i, title: "Predictive drive failures" },
  { re: /historian/i, title: "Historian outage" },
  { re: /raid|rebuild/i, title: "RAID rebuild" },
  { re: /psu|power supply/i, title: "PSU replacement" },
  { re: /ups|battery string/i, title: "UPS alarm" },
  { re: /\bpdu\b/i, title: "PDU fault" },
  { re: /ecc|dimm|memory error/i, title: "Memory errors" },
  { re: /fan/i, title: "Fan tray" },
  { re: /firmware/i, title: "Firmware window" },
  { re: /switch|flapping|uplink/i, title: "Switch fault" },
  { re: /firewall|routing|asymmetric/i, title: "Firewall fault" },
  { re: /tape/i, title: "Tape library firmware" },
  { re: /cable/i, title: "Cable tidy" },
  { re: /latency/i, title: "Storage latency" },
  { re: /patch|domain controller/i, title: "Patch window" },
  { re: /meeting|sit down|summer/i, title: "Maintenance meeting" },
]

const WEEKDAY_NAMES = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
]

function clipTitle(text: string): string {
  const sentence = text.split(/(?<=[.!?])\s/)[0]?.trim() || text.trim()
  if (sentence.length <= 64) return sentence || "New request"
  return `${sentence.slice(0, 61).trimEnd()}…`
}

function matchCustomer(text: string): string | null {
  const hay = text.toLowerCase()
  let best: { id: string; score: number } | null = null
  for (const customer of CUSTOMERS) {
    let score = 0
    for (const alias of customer.aliases) {
      if (hay.includes(alias)) score = Math.max(score, alias.length)
    }
    if (!best || score > best.score) best = { id: customer.id, score }
  }
  return best && best.score > 0 ? best.id : null
}

function matchSite(text: string, customerId: string | null): string | null {
  const hay = text.toLowerCase()
  const pool = customerId ? sitesFor(customerId) : SITES
  let best: { id: string; score: number } | null = null
  for (const site of pool) {
    let score = 0
    for (const alias of site.aliases) {
      if (alias.length < 4) continue
      if (hay.includes(alias)) score = Math.max(score, alias.length)
    }
    if (!best || score > best.score) best = { id: site.id, score }
  }
  if (best && best.score > 0) return best.id
  if (customerId) {
    const only = sitesFor(customerId)
    if (only.length === 1) return only[0].id
  }
  return null
}

function inferSkills(text: string): Skill[] {
  const found: Skill[] = []
  for (const pattern of SKILL_PATTERNS) {
    if (pattern.re.test(text) && !found.includes(pattern.skill)) found.push(pattern.skill)
  }
  if (/\b(server|host)\b/i.test(text) && found.length === 0) found.push("hardware")
  return found
}

function inferPriority(text: string): Priority {
  if (/\b(down|outage|offline|sev-?1|critical|production (is )?down|won't post|will not post|not posting|blind)\b/i.test(text)) {
    return "critical"
  }
  if (/\b(degraded|failing|predictive|intermittent|alarm|errors|ecc storm|thermal)\b/i.test(text)) {
    return "high"
  }
  if (/\b(when you can|no rush|whenever|low priority|next time)\b/i.test(text)) return "low"
  return "normal"
}

function upcomingWeekday(now: Date, target: number, forceNext: boolean): Date {
  const today = moscowMidnight(now)
  const current = moscowParts(today).weekday
  let delta = target - current
  if (forceNext && delta <= 0) delta += 7
  if (!forceNext && delta < 0) delta += 7
  return addDays(today, delta)
}

function phraseWindow(text: string, now: Date): TimeWindow | null {
  const hay = text.toLowerCase()
  const morning = /\bmorning\b/.test(hay)
  const afternoon = /\bafternoon\b/.test(hay)

  if (/\bnext week\b/.test(hay)) {
    const monday = addDays(startOfMonday(now), 7)
    return { start: atMoscow(monday, 9), end: atMoscow(monday, 18) }
  }

  const named = WEEKDAY_NAMES.findIndex((name) => new RegExp(`\\b${name}\\b`).test(hay))
  if (named >= 0) {
    const forceNext = new RegExp(`\\bnext ${WEEKDAY_NAMES[named]}\\b`).test(hay)
    const day = upcomingWeekday(now, named + 1, forceNext)
    if (morning) return { start: atMoscow(day, 9), end: atMoscow(day, 12) }
    if (afternoon) return { start: atMoscow(day, 13), end: atMoscow(day, 17) }
    return { start: atMoscow(day, 9), end: atMoscow(day, 18) }
  }

  if (/\btomorrow\b/.test(hay)) {
    let day = addDays(moscowMidnight(now), 1)
    while (isWeekend(day)) day = addDays(day, 1)
    if (morning) return { start: atMoscow(day, 9), end: atMoscow(day, 12) }
    if (afternoon) return { start: atMoscow(day, 13), end: atMoscow(day, 17) }
    return { start: atMoscow(day, 9), end: atMoscow(day, 18) }
  }

  if (/\btoday\b/.test(hay) || morning || afternoon) {
    const day = moscowMidnight(now)
    if (isWeekend(day) && !/\btoday\b/.test(hay)) return null
    if (morning) return { start: atMoscow(day, 9), end: atMoscow(day, 12) }
    if (afternoon) return { start: atMoscow(day, 13), end: atMoscow(day, 17) }
    if (/\btoday\b/.test(hay)) return { start: atMoscow(day, 9), end: atMoscow(day, 18) }
  }

  return null
}

function inferDuration(text: string, kind: JobKind, priority: Priority): number {
  if (kind === "call") return 30
  if (kind === "meeting") return 60
  if (/\b(rebuild|migration|cutover|host swap)\b/i.test(text)) return 180
  if (priority === "critical") return 180
  if (priority === "high") return 150
  return 120
}

export function readNote(text: string, now: Date): Draft {
  const trimmed = text.trim()
  if (!trimmed) {
    return {
      title: "",
      customerId: null,
      siteId: null,
      region: null,
      skills: [],
      priority: "normal",
      kind: "request",
      durationMin: 120,
      window: null,
      readings: ["Write the call the way the coordinator heard it."],
    }
  }

  const customerId = matchCustomer(trimmed)
  const siteId = matchSite(trimmed, customerId)
  const region = regionOfSite(siteId)
  const skills = inferSkills(trimmed)
  const priority = inferPriority(trimmed)
  const meeting = /\b(meeting|sit down|qbr)\b/i.test(trimmed)
  const called = /\b(called|phoned|rang)\b/i.test(trimmed)
  let kind: JobKind = "request"
  if (meeting && skills.length === 0) kind = "meeting"
  else if (skills.length > 0 || priority === "critical") kind = "visit"
  else if (called) kind = "call"

  const titleRule = TITLE_RULES.find((rule) => rule.re.test(trimmed))
  const title = titleRule?.title ?? clipTitle(trimmed)
  const window = phraseWindow(trimmed, now)
  const durationMin = inferDuration(trimmed, kind, priority)

  const readings: string[] = []
  const customer = customerById(customerId)
  const site = siteById(siteId)
  if (customer) {
    readings.push(
      site
        ? `This is ${customer.name}, ${site.name.toLowerCase()}.`
        : `This is ${customer.name}. The site is not in the note.`
    )
  } else {
    readings.push("No customer name matched the book.")
  }
  if (skills.length) {
    readings.push(`It needs ${skills.map((skill) => SKILL_LABEL[skill]).join(" and ")}.`)
  } else {
    readings.push("No fault skills in the note. Treat it as coordination until someone adds them.")
  }
  const priorityLine: Record<Priority, string> = {
    critical: "It reads as critical: someone is down.",
    high: "It reads as high: something is failing, and the box is still up.",
    normal: "Nothing in the note says this is on fire. Normal queue.",
    low: "They said it can wait.",
  }
  readings.push(priorityLine[priority])
  if (window) {
    readings.push(
      `They asked for ${formatDay(window.start)}, from ${formatTime(window.start)}.`
    )
  } else if (priority === "critical") {
    readings.push("No time was named. A critical job should take the next open hours.")
  }

  return {
    title,
    customerId,
    siteId,
    region,
    skills,
    priority,
    kind,
    durationMin,
    window,
    readings,
  }
}

function overlaps(start: number, end: number, otherStart: number, otherEnd: number): boolean {
  return start < otherEnd && end > otherStart
}

export function engineerJobsOnDay(
  engineerId: string,
  dayMidnight: Date,
  jobs: Job[],
  ignoreJobId?: string
): Job[] {
  const dayEnd = addDays(dayMidnight, 1).getTime()
  const dayStart = dayMidnight.getTime()
  return jobs.filter((job) => {
    if (job.engineerId !== engineerId || job.id === ignoreJobId) return false
    if (job.status === "inbox" || !job.start || !job.end) return false
    const start = Date.parse(job.start)
    const end = Date.parse(job.end)
    return overlaps(start, end, dayStart, dayEnd)
  })
}

export function conflicts(
  engineerId: string,
  start: Date,
  end: Date,
  jobs: Job[],
  ignoreJobId?: string
): Job[] {
  return jobs.filter((job) => {
    if (job.engineerId !== engineerId || job.id === ignoreJobId) return false
    if (job.status === "inbox" || !job.start || !job.end) return false
    return overlaps(start.getTime(), end.getTime(), Date.parse(job.start), Date.parse(job.end))
  })
}

interface SlotQuery {
  earliest: Date
  latest: Date
  durationMin: number
  siteId: string | null
  region: RegionId | null
  jobs: Job[]
  ignoreJobId?: string
}

function slotOnDay(engineerId: string, day: Date, query: SlotQuery): Date | null {
  if (isWeekend(day)) return null
  const dayJobs = engineerJobsOnDay(engineerId, day, query.jobs, query.ignoreJobId)
  if (query.region) {
    const elsewhere = dayJobs.some((job) => {
      const region = regionOfSite(job.siteId)
      return region !== null && region !== query.region
    })
    if (elsewhere) return null
  }

  const workStart = atMoscow(day, 9).getTime()
  const workEnd = atMoscow(day, 18).getTime()
  const earliest = Math.max(query.earliest.getTime(), workStart)
  const latest = Math.min(query.latest.getTime(), workEnd)
  if (earliest >= latest) return null

  const travel = 45 * 60 * 1000
  const blocks = dayJobs
    .map((job) => {
      const start = Date.parse(job.start!)
      const end = Date.parse(job.end!)
      const needsTravel =
        query.siteId !== null && job.siteId !== null && job.siteId !== query.siteId
      return {
        start: start - (needsTravel ? travel : 0),
        end: end + (needsTravel ? travel : 0),
      }
    })
    .sort((a, b) => a.start - b.start)

  const merged: { start: number; end: number }[] = []
  for (const block of blocks) {
    const last = merged[merged.length - 1]
    if (!last || block.start > last.end) merged.push({ ...block })
    else last.end = Math.max(last.end, block.end)
  }

  const duration = query.durationMin * 60 * 1000
  let cursor = roundUpToHalfHour(new Date(earliest)).getTime()
  if (cursor < earliest) cursor = roundUpToHalfHour(new Date(earliest + 1)).getTime()

  for (const block of merged) {
    if (cursor + duration <= block.start && cursor + duration <= latest) return new Date(cursor)
    if (block.end > cursor) {
      cursor = roundUpToHalfHour(new Date(block.end)).getTime()
    }
  }
  if (cursor + duration <= latest) return new Date(cursor)
  return null
}

function eachDay(from: Date, until: Date): Date[] {
  const days: Date[] = []
  let day = moscowMidnight(from)
  const last = moscowMidnight(until).getTime()
  for (let guard = 0; guard < 28 && day.getTime() <= last; guard++) {
    days.push(day)
    day = addDays(day, 1)
  }
  return days
}

function earliestSlot(engineerId: string, query: SlotQuery): Date | null {
  for (const day of eachDay(query.earliest, query.latest)) {
    const slot = slotOnDay(engineerId, day, query)
    if (slot) return slot
  }
  return null
}

export function bookedMinutes(engineerId: string, jobs: Job[], weekStart: Date): number {
  const weekEnd = addDays(weekStart, 7).getTime()
  const from = weekStart.getTime()
  let minutes = 0
  for (const job of jobs) {
    if (job.engineerId !== engineerId || !job.start || !job.end) continue
    if (job.status === "inbox") continue
    const start = Date.parse(job.start)
    const end = Date.parse(job.end)
    if (end <= from || start >= weekEnd) continue
    minutes += (Math.min(end, weekEnd) - Math.max(start, from)) / 60000
  }
  return minutes
}

export interface RecommendInput {
  skills: Skill[]
  priority: Priority
  region: RegionId | null
  siteId: string | null
  durationMin: number
  window: TimeWindow | null
  slaDue: Date | null
  now: Date
  jobs: Job[]
  ignoreJobId?: string
  excludeEngineerIds?: string[]
}

function alreadyThere(engineerId: string, day: Date, siteId: string | null, jobs: Job[], ignoreJobId?: string): boolean {
  if (!siteId) return false
  return engineerJobsOnDay(engineerId, day, jobs, ignoreJobId).some((job) => job.siteId === siteId)
}

export function recommend(input: RecommendInput): Recommendation[] {
  const deadline = input.slaDue ?? slaDeadline(input.priority, input.now)
  const earliest = roundUpToHalfHour(input.now)
  const lateHorizon = endOfNthBusinessDay(deadline, 4)
  const region = input.region
  const week = startOfMonday(input.now)

  const ranked: Recommendation[] = []

  for (const engineer of ENGINEERS) {
    if (input.excludeEngineerIds?.includes(engineer.id)) continue
    const matched = input.skills.filter((skill) => engineer.skills.includes(skill))
    const missing = input.skills.filter((skill) => !engineer.skills.includes(skill))
    const coverage = input.skills.length === 0 ? 1 : matched.length / input.skills.length
    const anyoneHasASkill =
      input.skills.length === 0 ||
      ENGINEERS.some(
        (other) =>
          !input.excludeEngineerIds?.includes(other.id) &&
          input.skills.some((skill) => other.skills.includes(skill))
      )
    if (coverage === 0 && anyoneHasASkill) continue

    let start: Date | null = null
    let fittedWindow = false
    if (input.window && input.window.end.getTime() > earliest.getTime()) {
      const windowEarliest = new Date(Math.max(earliest.getTime(), input.window.start.getTime()))
      start = earliestSlot(engineer.id, {
        earliest: windowEarliest,
        latest: input.window.end,
        durationMin: input.durationMin,
        siteId: input.siteId,
        region,
        jobs: input.jobs,
        ignoreJobId: input.ignoreJobId,
      })
      fittedWindow = start !== null
    }
    if (!start) {
      start = earliestSlot(engineer.id, {
        earliest,
        latest: deadline,
        durationMin: input.durationMin,
        siteId: input.siteId,
        region,
        jobs: input.jobs,
        ignoreJobId: input.ignoreJobId,
      })
    }
    let late = false
    if (!start) {
      start = earliestSlot(engineer.id, {
        earliest,
        latest: lateHorizon,
        durationMin: input.durationMin,
        siteId: input.siteId,
        region,
        jobs: input.jobs,
        ignoreJobId: input.ignoreJobId,
      })
      late = start !== null
    }
    if (!start) continue

    const end = new Date(start.getTime() + input.durationMin * 60 * 1000)
    const reasons: string[] = []
    const warnings: string[] = []
    let score = 0

    score += coverage * 40
    if (input.skills.length === 0) {
      reasons.push("The note did not name a skill, so this is a staffing guess.")
    } else if (coverage === 1) {
      reasons.push(`Covers ${matched.map((skill) => SKILL_LABEL[skill]).join(" and ")}.`)
    } else {
      warnings.push(`Missing ${missing.map((skill) => SKILL_LABEL[skill]).join(" and ")}.`)
    }

    if (region && engineer.region === region) {
      score += 18
      reasons.push(`Based in ${engineer.region === "spb" ? "Saint Petersburg" : engineer.region === "kazan" ? "Kazan" : "Moscow"}.`)
    } else if (region) {
      score += 2
      warnings.push("This site is outside their city.")
    } else {
      score += 8
    }

    if (!late && start.getTime() <= deadline.getTime()) {
      score += 16
      reasons.push(`Free ${formatWhen(start)}, inside the response window.`)
    } else {
      score += 3
      warnings.push(`Earliest opening, ${formatWhen(start)}, is after the response window.`)
    }

    if (fittedWindow) {
      score += 10
      reasons.push("That is the part of the day they asked for.")
    }

    const minutes = bookedMinutes(engineer.id, input.jobs, week)
    const capacity = engineer.weeklyHours * 60
    const util = capacity === 0 ? 1 : minutes / capacity
    score += Math.max(0, Math.round(14 * (1 - util)))
    if (util >= 0.9) warnings.push(`Already at ${Math.round(util * 100)}% of the week.`)
    else if (util < 0.55) reasons.push(`${Math.round(util * 100)}% of the week is still open.`)

    if (alreadyThere(engineer.id, moscowMidnight(start), input.siteId, input.jobs, input.ignoreJobId)) {
      score += 12
      reasons.push("Already on that site that day, so this avoids another trip.")
    }

    ranked.push({ engineerId: engineer.id, start, end, score, reasons, warnings, late })
  }

  ranked.sort((a, b) => b.score - a.score || a.start.getTime() - b.start.getTime())
  return ranked.slice(0, 3)
}

export function rebalance(jobs: Job[], now: Date, weekStart: Date): Move[] {
  const moves: Move[] = []
  const overloaded = ENGINEERS.filter((engineer) => {
    const minutes = bookedMinutes(engineer.id, jobs, weekStart)
    return minutes / (engineer.weeklyHours * 60) >= 0.85
  })

  for (const engineer of overloaded) {
    const movable = jobs
      .filter((job) => {
        if (job.engineerId !== engineer.id || job.status !== "scheduled") return false
        if (job.priority === "critical" || job.priority === "high") return false
        if (!job.start || !job.end) return false
        if (Date.parse(job.start) < now.getTime()) return false
        if (job.kind === "call") return false
        return true
      })
      .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))

    for (const job of movable) {
      const start = new Date(job.start!)
      const end = new Date(job.end!)
      const suggestions = recommend({
        skills: job.skills,
        priority: job.priority,
        region: regionOfSite(job.siteId) ?? engineer.region,
        siteId: job.siteId,
        durationMin: job.durationMin,
        window: { start, end },
        slaDue: job.slaDue ? new Date(job.slaDue) : null,
        now,
        jobs,
        ignoreJobId: job.id,
        excludeEngineerIds: [engineer.id],
      })
      const pick = suggestions.find((suggestion) => {
        if (suggestion.late || suggestion.warnings.some((warning) => warning.includes("outside their city"))) {
          return false
        }
        if (!sameMoscowDay(suggestion.start, start)) return false
        const destination = engineerById(suggestion.engineerId)
        if (!destination) return false
        const after =
          bookedMinutes(destination.id, jobs, weekStart) + job.durationMin
        return after / (destination.weeklyHours * 60) <= 0.75
      })
      if (!pick) continue
      const destination = engineerById(pick.engineerId)
      if (!destination) continue
      const fromPct = Math.round(
        (bookedMinutes(engineer.id, jobs, weekStart) / (engineer.weeklyHours * 60)) * 100
      )
      const toPct = Math.round(
        (bookedMinutes(destination.id, jobs, weekStart) / (destination.weeklyHours * 60)) * 100
      )
      moves.push({
        jobId: job.id,
        fromEngineerId: engineer.id,
        toEngineerId: destination.id,
        start: pick.start.toISOString(),
        end: pick.end.toISOString(),
        why: `${destination.name} can take “${job.title}” at ${formatTime(pick.start)}. ${engineer.name} is at ${fromPct}% of the week, and this visit only needs ${job.skills.map((skill) => SKILL_LABEL[skill]).join(" and ") || "a free pair of hands"}. ${destination.short} is at ${toPct}%.`,
      })
      if (moves.length >= 3) return moves
      break
    }
  }
  return moves
}

export function jobRegion(job: Pick<Job, "siteId">): RegionId | null {
  return regionOfSite(job.siteId)
}

export function isAtRisk(job: Job, now: Date): boolean {
  if (job.status === "done") return false
  if (job.priority !== "critical" && job.priority !== "high") return false
  if (!job.engineerId || !job.start) return true
  if (job.slaDue && Date.parse(job.start) > Date.parse(job.slaDue)) return true
  if (job.slaDue && !job.start && now.getTime() > Date.parse(job.slaDue)) return true
  return false
}

export { slaDeadline, hoursLabel }
