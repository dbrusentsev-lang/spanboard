import type { Priority } from "@/lib/types"

export const TZ = "Europe/Moscow"
const OFFSET_HOURS = 3

export function moscowWallToUtc(
  year: number,
  month: number,
  day: number,
  hour = 0,
  minute = 0
): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - OFFSET_HOURS, minute, 0, 0))
}

export interface MoscowParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  /** 1 Monday … 7 Sunday */
  weekday: number
}

const WEEKDAY: Record<string, number> = {
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
  Sun: 7,
}

export function moscowParts(date: Date): MoscowParts {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  })
  const parts = fmt.formatToParts(date)
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? ""
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: WEEKDAY[get("weekday")] ?? 1,
  }
}

export function moscowMidnight(date: Date): Date {
  const parts = moscowParts(date)
  return moscowWallToUtc(parts.year, parts.month, parts.day, 0, 0)
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000)
}

export function atMoscow(dayMidnight: Date, hour: number, minute = 0): Date {
  return new Date(dayMidnight.getTime() + (hour * 60 + minute) * 60 * 1000)
}

export function isWeekend(dayMidnight: Date): boolean {
  return moscowParts(dayMidnight).weekday >= 6
}

export function startOfMonday(date: Date): Date {
  const midnight = moscowMidnight(date)
  const weekday = moscowParts(midnight).weekday
  return addDays(midnight, -(weekday - 1))
}

export function weekDays(monday: Date): Date[] {
  return [0, 1, 2, 3, 4].map((offset) => addDays(monday, offset))
}

export function sameMoscowDay(a: Date, b: Date): boolean {
  const left = moscowParts(a)
  const right = moscowParts(b)
  return left.year === right.year && left.month === right.month && left.day === right.day
}

export function roundUpToHalfHour(date: Date): Date {
  const midnight = moscowMidnight(date)
  const step = 30 * 60 * 1000
  const rel = date.getTime() - midnight.getTime()
  const rounded = Math.ceil(rel / step) * step
  return new Date(midnight.getTime() + rounded)
}

function nextWorkStart(dayMidnight: Date): Date {
  let day = addDays(dayMidnight, 1)
  while (isWeekend(day)) day = addDays(day, 1)
  return atMoscow(day, 9)
}

/** Walk forward through 09:00–18:00 Moscow, skipping weekends. */
export function addWorkingHours(from: Date, hours: number): Date {
  let remaining = hours * 60
  let cursor = from
  for (let guard = 0; guard < 24 && remaining > 0; guard++) {
    const day = moscowMidnight(cursor)
    if (isWeekend(day)) {
      cursor = nextWorkStart(addDays(day, -1))
      continue
    }
    const workStart = atMoscow(day, 9).getTime()
    const workEnd = atMoscow(day, 18).getTime()
    const begin = Math.max(cursor.getTime(), workStart)
    if (begin >= workEnd) {
      cursor = nextWorkStart(day)
      continue
    }
    const available = (workEnd - begin) / 60000
    if (remaining <= available) return new Date(begin + remaining * 60000)
    remaining -= available
    cursor = nextWorkStart(day)
  }
  return cursor
}

export function endOfNthBusinessDay(from: Date, n: number): Date {
  let day = moscowMidnight(from)
  let left = n
  while (left > 0) {
    day = addDays(day, 1)
    if (!isWeekend(day)) left -= 1
  }
  return atMoscow(day, 18)
}

export function slaDeadline(priority: Priority, from: Date): Date {
  if (priority === "critical") return addWorkingHours(from, 8)
  if (priority === "high") return endOfNthBusinessDay(from, 1)
  if (priority === "normal") return endOfNthBusinessDay(from, 3)
  return endOfNthBusinessDay(from, 8)
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date)
}

export function formatDay(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date)
}

export function formatWeekRange(monday: Date): string {
  const friday = addDays(monday, 4)
  const left = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
  }).format(monday)
  const right = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
  }).format(friday)
  return `${left} – ${right}`
}

export function formatWhen(date: Date): string {
  return `${formatDay(date)} ${formatTime(date)}`
}

export function hoursLabel(minutes: number): string {
  const hours = minutes / 60
  const rounded = Math.round(hours * 10) / 10
  return Number.isInteger(rounded) ? `${rounded}h` : `${rounded}h`
}
