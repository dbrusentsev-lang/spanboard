"use client"

import { engineerById, ENGINEERS } from "@/lib/catalog"
import { JobCard } from "@/components/job-card"
import { bookedMinutes, rebalance, type Move } from "@/lib/dispatch"
import { addDays, formatDay, hoursLabel, sameMoscowDay, weekDays } from "@/lib/time"
import type { Job, RegionId } from "@/lib/types"
import { REGIONS } from "@/lib/types"
import { cn } from "cn"

export function Board({
  jobs,
  now,
  weekStart,
  onOpen,
  onMove,
}: {
  jobs: Job[]
  now: Date
  weekStart: Date
  onOpen: (id: string) => void
  onMove: (move: Move) => void
}) {
  const days = weekDays(weekStart)
  const moves = rebalance(jobs, now, weekStart)
  const waiting = jobs.filter((job) => job.status === "inbox").length
  const scheduled = jobs.filter(
    (job) => job.start && job.engineerId && sameWeek(job, weekStart)
  )

  return (
    <div className="flex flex-col gap-4">
      {moves.length > 0 && (
        <div className="rounded-lg border border-[#e7d3b0] bg-[#fbf6ec] px-4 py-3">
          <p className="font-heading text-base text-foreground">The week is lopsided</p>
          <ul className="mt-2 flex flex-col gap-2">
            {moves.map((move) => {
              const job = jobs.find((item) => item.id === move.jobId)
              return (
                <li key={move.jobId} className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <p className="max-w-3xl text-sm leading-relaxed text-foreground/90">{move.why}</p>
                  <button
                    type="button"
                    onClick={() => onMove(move)}
                    className="shrink-0 rounded-md bg-primary px-3 py-1.5 text-sm text-primary-foreground hover:bg-primary/90"
                  >
                    Move {job?.title ?? "visit"}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {waiting > 0 && (
        <p className="text-sm text-muted-foreground">
          {waiting} {waiting === 1 ? "request is" : "requests are"} still in the inbox, not on a lane.
        </p>
      )}

      {scheduled.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center">
          <p className="font-heading text-xl">This week is empty</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Nothing is placed between {formatDay(days[0])} and {formatDay(days[4])}. Log a request, or step back to a week that already has visits.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <div
            className="grid min-w-[920px]"
            style={{ gridTemplateColumns: "188px repeat(5, minmax(146px, 1fr))" }}
          >
            <div className="sticky left-0 z-20 border-b border-border bg-card" />
            {days.map((day) => {
              const today = sameMoscowDay(day, now)
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "border-b border-l border-border px-2 py-2",
                    today && "bg-[#f3ead6]"
                  )}
                >
                  <div className="text-[11px] uppercase tracking-wide text-muted-foreground">
                    {today ? "Today" : "\u00a0"}
                  </div>
                  <div className="font-heading text-lg leading-none">{formatDay(day)}</div>
                </div>
              )
            })}

            {REGIONS.map((region) => (
              <RegionBlock
                key={region.id}
                region={region.id}
                label={region.label}
                days={days}
                jobs={jobs}
                now={now}
                weekStart={weekStart}
                onOpen={onOpen}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function RegionBlock({
  region,
  label,
  days,
  jobs,
  now,
  weekStart,
  onOpen,
}: {
  region: RegionId
  label: string
  days: Date[]
  jobs: Job[]
  now: Date
  weekStart: Date
  onOpen: (id: string) => void
}) {
  const engineers = ENGINEERS.filter((engineer) => engineer.region === region)
  return (
    <>
      <div className="col-span-6 border-b border-border bg-muted/70 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
        {label}
      </div>
      {engineers.map((engineer) => {
        const minutes = bookedMinutes(engineer.id, jobs, weekStart)
        const pct = Math.round((minutes / (engineer.weeklyHours * 60)) * 100)
        return (
          <div key={engineer.id} className="col-span-6 grid grid-cols-subgrid">
            <div className="sticky left-0 z-10 border-b border-border bg-card px-3 py-2">
              <div className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: engineer.color }} />
                <span className="text-sm font-medium">{engineer.name}</span>
              </div>
              <div className="mt-0.5 pl-4 text-[11px] text-muted-foreground">{engineer.role}</div>
              <div className="mt-2 pl-4">
                <div className="h-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", pct >= 90 ? "bg-[#9a3412]" : "bg-foreground/70")}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <div className="mt-1 text-[11px] tabular-nums text-muted-foreground">
                  {hoursLabel(minutes)} / {engineer.weeklyHours}h · {pct}%
                </div>
              </div>
            </div>
            {days.map((day) => {
              const today = sameMoscowDay(day, now)
              const cellJobs = jobs
                .filter(
                  (job) =>
                    job.engineerId === engineer.id &&
                    job.start &&
                    job.status !== "inbox" &&
                    sameMoscowDay(new Date(job.start), day)
                )
                .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "flex min-h-28 flex-col gap-1.5 border-b border-l border-border p-1.5",
                    today && "bg-[#fbf6ec]"
                  )}
                >
                  {cellJobs.map((job) => (
                    <JobCard key={job.id} job={job} onOpen={onOpen} />
                  ))}
                </div>
              )
            })}
          </div>
        )
      })}
    </>
  )
}

function sameWeek(job: Job, weekStart: Date): boolean {
  if (!job.start) return false
  const start = Date.parse(job.start)
  return start >= weekStart.getTime() && start < addDays(weekStart, 7).getTime()
}

export function hottest(jobs: Job[], weekStart: Date): { name: string; pct: number } | null {
  let best: { name: string; pct: number } | null = null
  for (const engineer of ENGINEERS) {
    const pct = Math.round(
      (bookedMinutes(engineer.id, jobs, weekStart) / (engineer.weeklyHours * 60)) * 100
    )
    if (!best || pct > best.pct) best = { name: engineer.name, pct }
  }
  return best
}

export function engineerName(id: string): string {
  return engineerById(id)?.name ?? "Unassigned"
}
