"use client"

import { useMemo, useState, type ReactNode } from "react"
import { toast } from "sonner"
import { Board, hottest } from "@/components/board"
import { Composer } from "@/components/composer"
import { CrewView } from "@/components/crew-view"
import { InboxView } from "@/components/inbox-view"
import { JobSheet } from "@/components/job-sheet"
import { SitesView } from "@/components/sites-view"
import { type Move } from "@/lib/dispatch"
import { useDesk } from "@/lib/store"
import { addDays, formatWeekRange, sameMoscowDay, startOfMonday } from "@/lib/time"
import { cn } from "cn"
import { Button } from "@/components/ui/button"

type View = "board" | "inbox" | "crew" | "sites"

export function Desk() {
  const { ready, now, jobs, patch, restore } = useDesk()
  const [view, setView] = useState<View>("board")
  const [weekOffset, setWeekOffset] = useState(0)
  const [openId, setOpenId] = useState<string | null>(null)
  const [composing, setComposing] = useState(false)
  const [composerKey, setComposerKey] = useState(0)

  const weekStart = useMemo(
    () => (ready ? addDays(startOfMonday(now), weekOffset * 7) : new Date(0)),
    [ready, now, weekOffset]
  )

  const inboxCount = jobs.filter((job) => job.status === "inbox").length
  const visitsToday = jobs.filter(
    (job) =>
      job.kind === "visit" &&
      job.status !== "inbox" &&
      job.start &&
      sameMoscowDay(new Date(job.start), now)
  ).length
  const urgentWaiting = jobs.filter(
    (job) =>
      job.status === "inbox" && (job.priority === "critical" || job.priority === "high")
  ).length
  const load = ready ? hottest(jobs, weekStart) : null

  function applyMove(move: Move) {
    patch(move.jobId, {
      engineerId: move.toEngineerId,
      start: move.start,
      end: move.end,
      status: "scheduled",
    })
    toast.success("Visit moved.")
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
                Northspan Systems
              </p>
              <h1 className="font-heading text-4xl leading-none tracking-tight">Spanboard</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Field desk for meetings, calls, and engineer visits. Times are Moscow.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                setComposerKey((value) => value + 1)
                setComposing(true)
              }}
            >
              Log a request
            </Button>
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <nav className="flex gap-1 overflow-x-auto">
              <NavButton current={view} id="board" onSelect={setView}>
                Board
              </NavButton>
              <NavButton current={view} id="inbox" onSelect={setView}>
                Inbox{inboxCount > 0 ? ` ${inboxCount}` : ""}
              </NavButton>
              <NavButton current={view} id="crew" onSelect={setView}>
                Crew
              </NavButton>
              <NavButton current={view} id="sites" onSelect={setView}>
                Sites
              </NavButton>
            </nav>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setWeekOffset((value) => value - 1)}>
                Previous
              </Button>
              <button
                type="button"
                className="min-w-36 text-center text-sm"
                onClick={() => setWeekOffset(0)}
              >
                {ready ? formatWeekRange(weekStart) : "This week"}
              </button>
              <Button type="button" variant="outline" size="sm" onClick={() => setWeekOffset((value) => value + 1)}>
                Next
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1400px] flex-col gap-4 px-4 py-4 sm:px-6">
        {!ready ? (
          <div className="flex flex-col gap-2" aria-hidden>
            <div className="h-16 animate-pulse rounded-lg bg-muted" />
            <div className="h-64 animate-pulse rounded-lg bg-muted" />
          </div>
        ) : (
          <>
            <div className="grid gap-2 sm:grid-cols-3">
              <Pulse label="Visits today" value={String(visitsToday)} />
              <Pulse
                label="Inbox"
                value={String(inboxCount)}
                hint={
                  urgentWaiting > 0
                    ? `${urgentWaiting} high or critical, still unassigned`
                    : "Nothing urgent is waiting"
                }
              />
              <Pulse
                label="Heaviest week"
                value={load ? `${load.name.split(" ")[0]} ${load.pct}%` : "—"}
                hint={load && load.pct >= 90 ? "Over the line they can actually travel" : "Inside the week's hours"}
              />
            </div>

            {view === "board" && (
              <Board
                jobs={jobs}
                now={now}
                weekStart={weekStart}
                onOpen={setOpenId}
                onMove={applyMove}
              />
            )}
            {view === "inbox" && <InboxView jobs={jobs} now={now} onOpen={setOpenId} />}
            {view === "crew" && <CrewView jobs={jobs} weekStart={weekStart} onOpen={setOpenId} />}
            {view === "sites" && <SitesView jobs={jobs} onOpen={setOpenId} />}

            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span>Sample week for a fictional maintenance company. Changes stay in this browser.</span>
              <button
                type="button"
                className="underline-offset-2 hover:underline"
                onClick={() => {
                  restore()
                  setWeekOffset(0)
                  toast.success("Sample week restored.")
                }}
              >
                Restore sample week
              </button>
            </p>
          </>
        )}
      </main>

      <Composer key={composerKey} open={composing} onOpenChange={setComposing} />
      <JobSheet jobId={openId} onClose={() => setOpenId(null)} />
    </div>
  )
}

function NavButton({
  current,
  id,
  onSelect,
  children,
}: {
  current: View
  id: View
  onSelect: (view: View) => void
  children: ReactNode
}) {
  const on = current === id
  return (
    <button
      type="button"
      onClick={() => onSelect(id)}
      className={cn(
        "rounded-md px-3 py-1.5 text-sm",
        on ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted"
      )}
    >
      {children}
    </button>
  )
}

function Pulse({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2">
      <div className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground">{label}</div>
      <div className="mt-1 font-heading text-2xl leading-none">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  )
}
