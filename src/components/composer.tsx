"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { CUSTOMERS, engineerById, sitesFor } from "@/lib/catalog"
import { readNote, recommend, type Draft } from "@/lib/dispatch"
import { newJobId, useDesk } from "@/lib/store"
import { formatWhen, slaDeadline } from "@/lib/time"
import type { Job, JobKind, Priority } from "@/lib/types"
import { KIND_LABEL, PRIORITIES, SKILL_LABEL, SKILLS } from "@/lib/types"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const SAMPLES = [
  "Vektor Bank called. Cage 12, the backup host is throwing predictive failures on two SAS drives. They want someone tomorrow morning.",
  "Nordchem called. The production historian is down and the operators are blind. The host will not POST.",
  "Polytech wants to sit down next week about the summer maintenance window. Not a fault.",
]

export function Composer({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { jobs, upsert } = useDesk()
  const [clock] = useState(() => new Date())
  const [note, setNote] = useState("")
  const [draft, setDraft] = useState<Draft>(() => readNote("", clock))

  const ranked = useMemo(() => {
    if (!draft.title) return []
    return recommend({
      skills: draft.skills,
      priority: draft.priority,
      region: draft.region,
      siteId: draft.siteId,
      durationMin: draft.durationMin,
      window: draft.window,
      slaDue: slaDeadline(draft.priority, clock),
      now: clock,
      jobs,
    })
  }, [draft, jobs, clock])

  function onNote(value: string) {
    const clock = new Date()
    setNote(value)
    setDraft(readNote(value, clock))
  }

  function place(mode: "schedule" | "inbox") {
    const clock = new Date()
    const choice = mode === "schedule" ? ranked[0] : null
    if (mode === "schedule" && !choice) {
      toast.error("Dispatch could not find a slot. Leave it in the inbox.")
      return
    }
    const job: Job = {
      id: newJobId(),
      kind: draft.kind,
      title: draft.title.trim() || "Untitled request",
      customerId: draft.customerId,
      siteId: draft.siteId,
      engineerId: choice?.engineerId ?? null,
      start: choice ? choice.start.toISOString() : null,
      end: choice ? choice.end.toISOString() : null,
      priority: draft.priority,
      skills: draft.skills,
      status: choice ? "scheduled" : "inbox",
      notes: note.trim(),
      source: "call",
      loggedAt: clock.toISOString(),
      slaDue: slaDeadline(draft.priority, clock).toISOString(),
      durationMin: draft.durationMin,
    }
    upsert(job)
    const who = choice ? engineerById(choice.engineerId)?.name : null
    toast.success(
      who ? `${job.title} is with ${who}, ${formatWhen(choice!.start)}.` : `${job.title} is in the inbox.`
    )
    onOpenChange(false)
  }

  const sites = sitesFor(draft.customerId)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <div className="flex flex-col gap-4 overflow-y-auto p-4">
        <DialogHeader className="pr-8">
          <DialogTitle className="font-heading text-2xl">Log a request</DialogTitle>
          <DialogDescription>
            Write the call the way it was heard. Dispatch picks the customer, the fault, and who can take it.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((sample) => (
            <button
              key={sample}
              type="button"
              className="rounded-full border border-border px-2.5 py-1 text-left text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={() => onNote(sample)}
            >
              {sample.slice(0, 42)}…
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="note">What did they say?</Label>
          <Textarea
            id="note"
            value={note}
            onChange={(event) => onNote(event.target.value)}
            rows={4}
            placeholder="Severhost, hall 3. The backup host is logging ECC errors. Oleg can let someone in tomorrow afternoon."
          />
        </div>

        <div className="rounded-lg bg-muted/70 px-3 py-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Dispatch read
          </p>
          <ul className="mt-1 flex flex-col gap-0.5 text-sm">
            {draft.readings.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm">
            Title
            <input
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              className="h-8 rounded-lg border border-input bg-transparent px-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Customer
            <select
              value={draft.customerId ?? ""}
              onChange={(event) => {
                const customerId = event.target.value || null
                const site = sitesFor(customerId)[0]
                setDraft({
                  ...draft,
                  customerId,
                  siteId: site?.id ?? null,
                  region: site?.region ?? null,
                })
              }}
              className="h-8 rounded-lg border border-input bg-transparent px-2"
            >
              <option value="">Not in the book</option>
              {CUSTOMERS.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Site
            <select
              value={draft.siteId ?? ""}
              onChange={(event) => {
                const siteId = event.target.value || null
                const site = sites.find((item) => item.id === siteId)
                setDraft({ ...draft, siteId, region: site?.region ?? null })
              }}
              className="h-8 rounded-lg border border-input bg-transparent px-2"
            >
              <option value="">No site</option>
              {sites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}, {site.city}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Kind
            <select
              value={draft.kind}
              onChange={(event) => setDraft({ ...draft, kind: event.target.value as JobKind })}
              className="h-8 rounded-lg border border-input bg-transparent px-2"
            >
              {(Object.keys(KIND_LABEL) as JobKind[]).map((kind) => (
                <option key={kind} value={kind}>
                  {KIND_LABEL[kind]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Priority
            <select
              value={draft.priority}
              onChange={(event) =>
                setDraft({ ...draft, priority: event.target.value as Priority })
              }
              className="h-8 rounded-lg border border-input bg-transparent px-2"
            >
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm">
            Duration
            <select
              value={draft.durationMin}
              onChange={(event) => setDraft({ ...draft, durationMin: Number(event.target.value) })}
              className="h-8 rounded-lg border border-input bg-transparent px-2"
            >
              {[30, 60, 90, 120, 150, 180, 240].map((minutes) => (
                <option key={minutes} value={minutes}>
                  {minutes} min
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SKILLS.map((skill) => {
            const on = draft.skills.includes(skill)
            return (
              <button
                key={skill}
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    skills: on
                      ? draft.skills.filter((item) => item !== skill)
                      : [...draft.skills, skill],
                  })
                }
                className={
                  on
                    ? "rounded-full bg-primary px-2.5 py-1 text-xs text-primary-foreground"
                    : "rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground"
                }
              >
                {SKILL_LABEL[skill]}
              </button>
            )
          })}
        </div>

        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            Who should take it
          </p>
          {ranked.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              {draft.title ? "No engineer has a slot inside the search." : "The note is still empty."}
            </p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {ranked.map((suggestion) => {
                const engineer = engineerById(suggestion.engineerId)
                return (
                  <li key={suggestion.engineerId} className="rounded-md border border-border px-3 py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium">{engineer?.name}</span>
                      <span className="text-xs tabular-nums text-muted-foreground">
                        {formatWhen(suggestion.start)}
                      </span>
                    </div>
                    <ul className="mt-1 text-sm text-foreground/85">
                      {suggestion.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                      {suggestion.warnings.map((warning) => (
                        <li key={warning} className="text-[#9a3412]">
                          {warning}
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-border bg-card px-4 py-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" disabled={!draft.title.trim()} onClick={() => place("inbox")}>
            Leave in the inbox
          </Button>
          <Button type="button" disabled={!draft.title.trim() || ranked.length === 0} onClick={() => place("schedule")}>
            Place on the board
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
