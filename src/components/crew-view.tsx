"use client"

import { ENGINEERS } from "@/lib/catalog"
import { customerById } from "@/lib/catalog"
import { bookedMinutes } from "@/lib/dispatch"
import { addDays, formatTime, hoursLabel } from "@/lib/time"
import type { Job } from "@/lib/types"
import { REGIONS, SKILL_LABEL } from "@/lib/types"
import { cn } from "cn"

export function CrewView({
  jobs,
  weekStart,
  onOpen,
}: {
  jobs: Job[]
  weekStart: Date
  onOpen: (id: string) => void
}) {
  const ranked = ENGINEERS.map((engineer) => {
    const minutes = bookedMinutes(engineer.id, jobs, weekStart)
    const pct = Math.round((minutes / (engineer.weeklyHours * 60)) * 100)
    return { engineer, minutes, pct }
  }).sort((a, b) => b.pct - a.pct)

  return (
    <div>
      <h2 className="font-heading text-2xl">Crew</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Hours are site work, not the clock. Travel between rooms is already taken out of the week, which is why a full lane sits near {ENGINEERS[0].weeklyHours}h rather than 40.
      </p>
      <ul className="mt-4 grid gap-3 lg:grid-cols-2">
        {ranked.map(({ engineer, minutes, pct }) => {
          const region = REGIONS.find((item) => item.id === engineer.region)?.label
          const weekJobs = jobs
            .filter((job) => {
              if (job.engineerId !== engineer.id || !job.start || !job.end) return false
              const start = Date.parse(job.start)
              return start >= weekStart.getTime() && start < addDays(weekStart, 7).getTime()
            })
            .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))
          return (
            <li key={engineer.id} className="rounded-lg border border-border bg-card px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full" style={{ background: engineer.color }} />
                    <h3 className="text-base font-medium">{engineer.name}</h3>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {engineer.role} · {region}
                  </p>
                </div>
                <div className="text-right text-sm tabular-nums">
                  <div className={cn(pct >= 90 && "font-medium text-[#9a3412]")}>{pct}%</div>
                  <div className="text-xs text-muted-foreground">
                    {hoursLabel(minutes)} / {engineer.weeklyHours}h
                  </div>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full", pct >= 90 ? "bg-[#9a3412]" : "bg-foreground/75")}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                {engineer.skills.map((skill) => SKILL_LABEL[skill]).join(" · ")}
              </p>
              {weekJobs.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Nothing on this week.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-1">
                  {weekJobs.map((job) => (
                    <li key={job.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(job.id)}
                        className="flex w-full items-baseline justify-between gap-3 rounded-md px-1 py-1 text-left text-sm hover:bg-muted"
                      >
                        <span className="truncate">
                          {job.title}
                          <span className="text-muted-foreground">
                            {" "}
                            · {customerById(job.customerId)?.name ?? "Internal"}
                          </span>
                        </span>
                        <span className="shrink-0 tabular-nums text-xs text-muted-foreground">
                          {formatTime(new Date(job.start!))}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
