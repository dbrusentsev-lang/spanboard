import assert from "node:assert/strict"
import test from "node:test"
import { conflicts, recommend, rebalance, readNote } from "./dispatch.ts"
import { buildSeed } from "./seed.ts"
import { formatTime, moscowWallToUtc, sameMoscowDay, slaDeadline } from "./time.ts"

const now = moscowWallToUtc(2026, 12, 7, 13, 30)

test("a drive-failure call becomes a Vektor visit for tomorrow morning", () => {
  const draft = readNote(
    "Vektor Bank called. Cage 12, the backup host is throwing predictive failures on two SAS drives. They want someone tomorrow morning.",
    now
  )
  assert.equal(draft.customerId, "vektor")
  assert.equal(draft.siteId, "vektor-primary")
  assert.equal(draft.priority, "high")
  assert.equal(draft.kind, "visit")
  assert.ok(draft.skills.includes("storage"))
  assert.ok(draft.skills.includes("hardware"))
  assert.ok(draft.window)
  assert.equal(formatTime(draft.window.start), "09:00")
  assert.equal(draft.window.start.getUTCDate(), 8)
})

test("a plant that is blind is a critical Kazan visit, and Timur is first", () => {
  const jobs = buildSeed(now)
  const note = readNote(
    "Nordchem called. The production historian is down and the operators are blind. The host will not POST.",
    now
  )
  assert.equal(note.priority, "critical")
  assert.equal(note.siteId, "nord-plant")
  const ranked = recommend({
    skills: note.skills,
    priority: note.priority,
    region: note.region,
    siteId: note.siteId,
    durationMin: note.durationMin,
    window: note.window,
    slaDue: slaDeadline(note.priority, now),
    now,
    jobs,
  })
  assert.equal(ranked[0]?.engineerId, "timur")
  assert.equal(ranked[0]?.late, false)
})

test("the Severhost ECC storm waits for Marina, who is already in hall 3 on Tuesday", () => {
  const jobs = buildSeed(now)
  const job = jobs.find((item) => item.id === "sever-ecc")
  assert.ok(job)
  const ranked = recommend({
    skills: job.skills,
    priority: job.priority,
    region: "spb",
    siteId: job.siteId,
    durationMin: job.durationMin,
    window: null,
    slaDue: job.slaDue ? new Date(job.slaDue) : null,
    now,
    jobs,
  })
  assert.equal(ranked[0]?.engineerId, "marina")
  const tuesday = moscowWallToUtc(2026, 12, 8, 0, 0)
  assert.equal(sameMoscowDay(ranked[0].start, tuesday), true)
  assert.match(ranked[0].reasons.join(" "), /Already on that site/)
})

test("Irina's fan tray moves to Olga without slipping the day", () => {
  const jobs = buildSeed(now)
  const moves = rebalance(jobs, now, moscowWallToUtc(2026, 12, 7, 0, 0))
  const fans = moves.find((move) => move.jobId === "irina-thu-fans")
  assert.ok(fans, `expected a move, got ${moves.map((move) => move.jobId).join(", ")}`)
  assert.equal(fans.toEngineerId, "olga")
  assert.equal(fans.fromEngineerId, "irina")
  assert.equal(formatTime(new Date(fans.start)), "10:00")
})

test("tomorrow morning at Vektor does not go to the engineer who is already full", () => {
  const jobs = buildSeed(now)
  const draft = readNote(
    "Vektor Bank called. Cage 12, the backup host is throwing predictive failures on two SAS drives. They want someone tomorrow morning.",
    now
  )
  const ranked = recommend({
    skills: draft.skills,
    priority: draft.priority,
    region: draft.region,
    siteId: draft.siteId,
    durationMin: draft.durationMin,
    window: draft.window,
    slaDue: slaDeadline(draft.priority, now),
    now,
    jobs,
  })
  assert.equal(ranked[0]?.engineerId, "pavel")
  assert.equal(ranked[0]?.late, false)
  assert.equal(formatTime(ranked[0].start), "09:00")
  assert.equal(ranked[0].start.getUTCDate(), 8)
})

test("a taken engineer is not given a second job on top of the first", () => {
  const jobs = buildSeed(now)
  const thursdayMorning = moscowWallToUtc(2026, 12, 10, 9, 0)
  const ranked = recommend({
    skills: ["network"],
    priority: "normal",
    region: "moscow",
    siteId: "lumen-hq",
    durationMin: 120,
    window: {
      start: thursdayMorning,
      end: moscowWallToUtc(2026, 12, 10, 12, 0),
    },
    slaDue: moscowWallToUtc(2026, 12, 10, 18, 0),
    now: thursdayMorning,
    jobs,
  })
  for (const suggestion of ranked) {
    assert.equal(
      conflicts(suggestion.engineerId, suggestion.start, suggestion.end, jobs).length,
      0
    )
  }
  const pavel = ranked.find((item) => item.engineerId === "pavel")
  assert.ok(pavel)
  assert.ok(pavel.start.getTime() >= moscowWallToUtc(2026, 12, 10, 12, 0).getTime())
})
