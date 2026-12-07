import { customerById, engineerById } from "@/lib/catalog"
import { formatTime } from "@/lib/time"
import type { Job } from "@/lib/types"
import { KIND_LABEL } from "@/lib/types"
import { cn } from "cn"

const PRIORITY: Record<Job["priority"], string> = {
  critical: "text-[#9a3412]",
  high: "text-[#92400e]",
  normal: "text-muted-foreground",
  low: "text-muted-foreground",
}

export function JobCard({ job, onOpen }: { job: Job; onOpen: (id: string) => void }) {
  const customer = customerById(job.customerId)
  const engineer = engineerById(job.engineerId)
  const start = job.start ? new Date(job.start) : null
  const end = job.end ? new Date(job.end) : null

  return (
    <button
      type="button"
      onClick={() => onOpen(job.id)}
      className={cn(
        "w-full rounded-md border border-border bg-card px-2 py-1.5 text-left shadow-[0_1px_0_rgba(60,40,10,0.04)] transition hover:border-foreground/25",
        job.status === "done" && "opacity-60"
      )}
      style={{ borderLeftWidth: 3, borderLeftColor: engineer?.color ?? "var(--border)" }}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[11px] tabular-nums text-muted-foreground">
          {start && end ? `${formatTime(start)}–${formatTime(end)}` : "Unscheduled"}
        </span>
        <span className={cn("text-[10px] font-medium uppercase tracking-wide", PRIORITY[job.priority])}>
          {job.priority}
        </span>
      </div>
      <div className="mt-0.5 text-[13px] font-medium leading-snug text-foreground">{job.title}</div>
      <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <span className="truncate">{customer?.name ?? "Internal"}</span>
        {job.kind !== "visit" || job.status === "done" ? (
          <span className="shrink-0">{job.status === "done" ? "Done" : KIND_LABEL[job.kind]}</span>
        ) : null}
      </div>
    </button>
  )
}
