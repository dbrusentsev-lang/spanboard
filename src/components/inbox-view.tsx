"use client"

import { customerById, engineerById, siteById } from "@/lib/catalog"
import { recommend } from "@/lib/dispatch"
import { formatTime, formatWhen } from "@/lib/time"
import type { Job } from "@/lib/types"
import { regionOfSite } from "@/lib/catalog"
import { cn } from "cn"

const ORDER: Record<Job["priority"], number> = {
  critical: 0,
  high: 1,
  normal: 2,
  low: 3,
}

export function InboxView({
  jobs,
  now,
  onOpen,
}: {
  jobs: Job[]
  now: Date
  onOpen: (id: string) => void
}) {
  const waiting = jobs
    .filter((job) => job.status === "inbox")
    .sort((a, b) => ORDER[a.priority] - ORDER[b.priority] || a.title.localeCompare(b.title))
  const logged = jobs
    .filter((job) => job.kind === "call" && job.status === "done")
    .sort((a, b) => Date.parse(b.loggedAt) - Date.parse(a.loggedAt))

  return (
    <div className="flex flex-col gap-8">
      <section>
        <h2 className="font-heading text-2xl">Waiting</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Calls and requests that do not have an engineer yet. Dispatch names a person and a slot from the skills, the city, and the hours still open.
        </p>
        {waiting.length === 0 ? (
          <p className="mt-6 rounded-lg border border-dashed border-border px-4 py-8 text-sm text-muted-foreground">
            The inbox is clear. New calls land here until someone gives them a slot.
          </p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {waiting.map((job) => (
              <InboxRow key={job.id} job={job} jobs={jobs} now={now} onOpen={onOpen} />
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="font-heading text-2xl">Already logged</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Phone notes that have been written down. They stay here even after a visit is on the board.
        </p>
        {logged.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No calls logged yet.</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-2">
            {logged.map((job) => {
              const customer = customerById(job.customerId)
              return (
                <li key={job.id}>
                  <button
                    type="button"
                    onClick={() => onOpen(job.id)}
                    className="w-full rounded-lg border border-border bg-card px-3 py-2 text-left hover:border-foreground/25"
                  >
                    <div className="text-sm font-medium">{job.title}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      {customer?.name ?? "No customer"}
                      {job.start ? ` · ${formatWhen(new Date(job.start))}` : ""}
                    </div>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}

function InboxRow({
  job,
  jobs,
  now,
  onOpen,
}: {
  job: Job
  jobs: Job[]
  now: Date
  onOpen: (id: string) => void
}) {
  const customer = customerById(job.customerId)
  const site = siteById(job.siteId)
  const ranked = recommend({
    skills: job.skills,
    priority: job.priority,
    region: regionOfSite(job.siteId),
    siteId: job.siteId,
    durationMin: job.durationMin,
    window: null,
    slaDue: job.slaDue ? new Date(job.slaDue) : null,
    now,
    jobs,
    ignoreJobId: job.id,
  })
  const top = ranked[0]
  const engineer = top ? engineerById(top.engineerId) : undefined

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(job.id)}
        className="flex w-full flex-col gap-1 rounded-lg border border-border bg-card px-3 py-3 text-left hover:border-foreground/25 sm:flex-row sm:items-start sm:justify-between"
      >
        <div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "text-[10px] font-medium uppercase tracking-wide",
                job.priority === "critical" && "text-[#9a3412]",
                job.priority === "high" && "text-[#92400e]",
                (job.priority === "normal" || job.priority === "low") && "text-muted-foreground"
              )}
            >
              {job.priority}
            </span>
            <span className="text-sm font-medium">{job.title}</span>
          </div>
          <div className="mt-1 text-sm text-muted-foreground">
            {customer?.name ?? "No customer"}
            {site ? ` · ${site.name}, ${site.city}` : ""}
          </div>
          <p className="mt-1 line-clamp-2 max-w-2xl text-sm text-foreground/80">{job.notes}</p>
        </div>
        <div className="shrink-0 text-sm sm:max-w-xs sm:text-right">
          {engineer && top ? (
            <>
              <div className="font-medium">{engineer.name}</div>
              <div className="text-muted-foreground">
                {formatWhen(top.start)}–{formatTime(top.end)}
              </div>
            </>
          ) : (
            <div className="text-muted-foreground">No one fits this week</div>
          )}
        </div>
      </button>
    </li>
  )
}
