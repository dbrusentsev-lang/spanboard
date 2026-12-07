export type RegionId = "moscow" | "spb" | "kazan"

export type Skill =
  | "hardware"
  | "storage"
  | "network"
  | "os"
  | "power"
  | "virtualization"

export type Priority = "critical" | "high" | "normal" | "low"

export type JobKind = "visit" | "meeting" | "call" | "request"

export type JobStatus = "inbox" | "scheduled" | "done"

export type JobSource = "call" | "email" | "portal" | "internal"

export interface Customer {
  id: string
  name: string
  contract: string
  contact: string
  phone: string
  aliases: string[]
}

export interface Site {
  id: string
  customerId: string
  name: string
  city: string
  region: RegionId
  address: string
  access: string
  aliases: string[]
}

export interface Engineer {
  id: string
  name: string
  short: string
  region: RegionId
  skills: Skill[]
  /** Hours of site work this person can carry in a week, after travel. */
  weeklyHours: number
  color: string
  role: string
}

export interface Job {
  id: string
  kind: JobKind
  title: string
  customerId: string | null
  siteId: string | null
  engineerId: string | null
  start: string | null
  end: string | null
  priority: Priority
  skills: Skill[]
  status: JobStatus
  notes: string
  source: JobSource
  loggedAt: string
  slaDue: string | null
  durationMin: number
}

export const REGIONS: { id: RegionId; label: string }[] = [
  { id: "moscow", label: "Moscow" },
  { id: "spb", label: "Saint Petersburg" },
  { id: "kazan", label: "Kazan" },
]

export const SKILLS: Skill[] = [
  "hardware",
  "storage",
  "network",
  "os",
  "power",
  "virtualization",
]

export const SKILL_LABEL: Record<Skill, string> = {
  hardware: "hardware",
  storage: "storage",
  network: "network",
  os: "operating systems",
  power: "power",
  virtualization: "virtualization",
}

export const PRIORITIES: Priority[] = ["critical", "high", "normal", "low"]

export const KIND_LABEL: Record<JobKind, string> = {
  visit: "Visit",
  meeting: "Meeting",
  call: "Call",
  request: "Request",
}

export function regionLabel(id: RegionId | null): string {
  if (!id) return "Unspecified"
  return REGIONS.find((region) => region.id === id)?.label ?? id
}
