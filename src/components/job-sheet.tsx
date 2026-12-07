"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { customerById, ENGINEERS, engineerById, regionOfSite, siteById } from "@/lib/catalog"
import { conflicts, recommend } from "@/lib/dispatch"
import { useDesk } from "@/lib/store"
import {
  addDays,
  atMoscow,
  formatDay,
  formatTime,
  formatWhen,
  moscowMidnight,
  moscowParts,
  startOfMonday,
  weekDays,
} from "@/lib/time"
import type { Job, Priority } from "@/lib/types"
import { KIND_LABEL, PRIORITIES, SKILL_LABEL } from "@/lib/types"
import { Button } from "@/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"

export function JobSheet({
  jobId,
  onClose,
}: {
  jobId: string | null
  onClose: () => void
}) {
  const { jobs, now, patch } = useDesk()
  const job = jobs.find((item) => item.id === jobId) ?? null

  return (
    <Sheet open={job !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md" side="right">
        {job ? (
          <JobBody key={job.id} job={job} jobs={jobs} now={now} patch={patch} onClose={onClose} />
        ) : null}
      </SheetContent>
    </Sheet>
  )
}

function JobBody({
  job,
  jobs,
  now,
  patch,
  onClose,
}: {
  job: Job
  jobs: Job[]
  now: Date
  patch: (id: string, partial: Partial<Job>) => void
  onClose: () => void
}) {
  const customer = customerById(job.customerId)
  const site = siteById(job.siteId)
  const engineer = engineerById(job.engineerId)
  const [engineerId, setEngineerId] = useState(job.engineerId ?? "")
  const [dayKey, setDayKey] = useState(() => dayKeyOf(job.start ? new Date(job.start) : now))
  const [startTime, setStartTime] = useState(() =>
    timeKey(job.start ? new Date(job.start) : atMoscow(moscowMidnight(now), 9))
  )
  const [error, setError] = useState<string | null>(null)

  const days = useMemo(() => {
    const monday = startOfMonday(now)
    return [...weekDays(monday), ...weekDays(addDays(monday, 7))]
  }, [now])

  const ranked = useMemo(() => {
    const suggestions = recommend({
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
      excludeEngineerIds: job.engineerId ? [job.engineerId] : [],
    })
    if (!job.engineerId) return suggestions
    return suggestions.filter(
      (suggestion) =>
        !suggestion.late &&
        !suggestion.warnings.some((warning) => warning.includes("outside their city"))
    )
  }, [job, jobs, now])

  function assign(engineerIdNext: string, start: Date, end: Date, kind: Job["kind"]) {
    const clashes = conflicts(engineerIdNext, start, end, jobs, job.id)
    if (clashes.length > 0) {
      setError(`${engineerById(engineerIdNext)?.name ?? "That engineer"} is already on ${clashes[0].title}.`)
      return
    }
    patch(job.id, {
      engineerId: engineerIdNext,
      start: start.toISOString(),
      end: end.toISOString(),
      status: "scheduled",
      kind: job.kind === "call" || job.kind === "request" ? "visit" : kind,
      durationMin: Math.round((end.getTime() - start.getTime()) / 60000),
    })
    toast.success(`${job.title} is with ${engineerById(engineerIdNext)?.name}.`)
    onClose()
  }

  function saveManual() {
    if (!engineerId) {
      setError("Pick an engineer, or return the job to the inbox.")
      return
    }
    const day = days.find((item) => dayKeyOf(item) === dayKey) ?? days[0]
    const [hour, minute] = startTime.split(":").map(Number)
    const start = atMoscow(day, hour, minute)
    const end = new Date(start.getTime() + job.durationMin * 60 * 1000)
    assign(engineerId, start, end, job.kind)
  }

  return (
    <>
      <SheetHeader>
        <SheetTitle className="pr-8 font-heading text-2xl leading-tight">{job.title}</SheetTitle>
        <SheetDescription>
          {KIND_LABEL[job.kind]} · {job.priority}
          {job.status === "done" ? " · done" : ""}
        </SheetDescription>
      </SheetHeader>

      <div className="flex flex-col gap-4 px-4 pb-6">
        <div className="text-sm">
          <div className="font-medium">{customer?.name ?? "Internal"}</div>
          {site ? (
            <p className="mt-1 text-muted-foreground">
              {site.name}, {site.city}. {site.access}
            </p>
          ) : (
            <p className="mt-1 text-muted-foreground">No site. This stays at the desk.</p>
          )}
          {customer && (
            <p className="mt-1 text-muted-foreground">
              {customer.contract}. {customer.contact}, {customer.phone}.
            </p>
          )}
        </div>

        <p className="text-sm leading-relaxed">{job.notes}</p>

        <p className="text-xs text-muted-foreground">
          {job.skills.length
            ? job.skills.map((skill) => SKILL_LABEL[skill]).join(" · ")
            : "No skill tagged"}
          {engineer ? ` · currently ${engineer.name}` : " · nobody assigned"}
          {job.start ? ` · ${formatWhen(new Date(job.start))}` : ""}
          {job.slaDue ? ` · respond by ${formatWhen(new Date(job.slaDue))}` : ""}
        </p>

        {job.status !== "done" && ranked.length === 0 && job.engineerId && (
          <p className="text-sm text-muted-foreground">
            No one else in this city is free for these skills.
          </p>
        )}

        {job.status !== "done" && ranked.length > 0 && (
          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
              {job.engineerId ? "Someone with more room" : "Dispatch"}
            </p>
            <ul className="mt-2 flex flex-col gap-2">
              {ranked.map((suggestion) => {
                const person = engineerById(suggestion.engineerId)
                return (
                  <li key={suggestion.engineerId} className="rounded-md border border-border p-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">{person?.name}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatDay(suggestion.start)} {formatTime(suggestion.start)}
                      </span>
                    </div>
                    <ul className="mt-1 text-sm">
                      {suggestion.reasons.slice(0, 3).map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                      {suggestion.warnings.map((warning) => (
                        <li key={warning} className="text-[#9a3412]">
                          {warning}
                        </li>
                      ))}
                    </ul>
                    <Button
                      type="button"
                      size="sm"
                      className="mt-2"
                      onClick={() =>
                        assign(suggestion.engineerId, suggestion.start, suggestion.end, job.kind)
                      }
                    >
                      Assign {person?.short}
                    </Button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {job.status !== "done" && (
          <div className="rounded-md border border-border p-3">
            <p className="text-sm font-medium">Place it yourself</p>
            <div className="mt-2 grid gap-2">
              <select
                value={engineerId}
                onChange={(event) => setEngineerId(event.target.value)}
                className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                aria-label="Engineer"
              >
                <option value="">Unassigned</option>
                {ENGINEERS.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={dayKey}
                  onChange={(event) => setDayKey(event.target.value)}
                  className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                  aria-label="Day"
                >
                  {days.map((day) => (
                    <option key={dayKeyOf(day)} value={dayKeyOf(day)}>
                      {formatDay(day)}
                    </option>
                  ))}
                </select>
                <select
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                  className="h-8 rounded-lg border border-input bg-transparent px-2 text-sm"
                  aria-label="Start"
                >
                  {TIMES.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center justify-between text-sm">
                Priority
                <select
                  value={job.priority}
                  onChange={(event) => patch(job.id, { priority: event.target.value as Priority })}
                  className="h-8 rounded-lg border border-input bg-transparent px-2"
                  aria-label="Priority"
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            {error && <p className="mt-2 text-sm text-[#9a3412]">{error}</p>}
            <Button type="button" variant="outline" className="mt-3" onClick={saveManual}>
              Save this slot
            </Button>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {job.status !== "done" && (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                patch(job.id, { status: "done" })
                toast.success(`${job.title} marked done.`)
                onClose()
              }}
            >
              Mark done
            </Button>
          )}
          {job.status !== "inbox" && (
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                patch(job.id, {
                  status: "inbox",
                  engineerId: null,
                  start: null,
                  end: null,
                })
                toast.success(`${job.title} is back in the inbox.`)
                onClose()
              }}
            >
              Return to inbox
            </Button>
          )}
        </div>
      </div>
    </>
  )
}

const TIMES = Array.from({ length: 18 }, (_, index) => {
  const hour = 9 + Math.floor(index / 2)
  const minute = index % 2 === 0 ? "00" : "30"
  return `${String(hour).padStart(2, "0")}:${minute}`
})

function dayKeyOf(date: Date): string {
  const parts = moscowParts(date)
  return `${parts.year}-${parts.month}-${parts.day}`
}

function timeKey(date: Date): string {
  const parts = moscowParts(date)
  const minute = parts.minute < 30 ? "00" : "30"
  const hour = Math.min(17, Math.max(9, parts.hour))
  return `${String(hour).padStart(2, "0")}:${minute}`
}
