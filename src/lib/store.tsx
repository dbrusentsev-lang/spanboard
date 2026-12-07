"use client"

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react"
import { buildSeed } from "@/lib/seed"
import type { Job } from "@/lib/types"

const KEY = "spanboard.jobs.v1"
const CHANGE = "spanboard-change"

let clientJobs: Job[] | null = null

function load(now: Date): Job[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return buildSeed(now)
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed) || parsed.length === 0) return buildSeed(now)
    const jobs = parsed as Job[]
    if (!jobs.every((job) => job && typeof job.id === "string" && typeof job.title === "string")) {
      return buildSeed(now)
    }
    return jobs
  } catch {
    return buildSeed(now)
  }
}

function readClient(): Job[] {
  if (!clientJobs) clientJobs = load(new Date())
  return clientJobs
}

function writeClient(jobs: Job[]) {
  clientJobs = jobs
  localStorage.setItem(KEY, JSON.stringify(jobs))
  window.dispatchEvent(new Event(CHANGE))
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener(CHANGE, onStoreChange)
  return () => window.removeEventListener(CHANGE, onStoreChange)
}

function useJobList(): Job[] | null {
  return useSyncExternalStore(subscribe, readClient, () => null)
}

interface DeskStore {
  ready: boolean
  now: Date
  jobs: Job[]
  upsert: (job: Job) => void
  patch: (id: string, partial: Partial<Job>) => void
  restore: () => void
}

const Ctx = createContext<DeskStore | null>(null)

export function DeskProvider({ children }: { children: ReactNode }) {
  const stored = useJobList()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const jobs = stored ?? []
  const value: DeskStore = {
    ready: stored !== null,
    now,
    jobs,
    upsert: (job) => {
      const list = readClient()
      const index = list.findIndex((item) => item.id === job.id)
      if (index === -1) {
        writeClient([job, ...list])
        return
      }
      const next = list.slice()
      next[index] = job
      writeClient(next)
    },
    patch: (id, partial) => {
      writeClient(readClient().map((job) => (job.id === id ? { ...job, ...partial } : job)))
    },
    restore: () => {
      writeClient(buildSeed(new Date()))
      setNow(new Date())
    },
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDesk(): DeskStore {
  const value = useContext(Ctx)
  if (!value) throw new Error("useDesk must be used inside DeskProvider")
  return value
}

export function newJobId(): string {
  return `job_${Math.random().toString(36).slice(2, 10)}`
}
