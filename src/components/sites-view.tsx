"use client"

import { CUSTOMERS, SITES } from "@/lib/catalog"
import type { Job } from "@/lib/types"
import { regionLabel } from "@/lib/types"

export function SitesView({ jobs, onOpen }: { jobs: Job[]; onOpen: (id: string) => void }) {
  return (
    <div>
      <h2 className="font-heading text-2xl">Sites</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        The book of rooms this desk covers. A contract line is the promise. The response window on a job still comes from how bad the fault is.
      </p>
      <div className="mt-4 flex flex-col gap-4">
        {CUSTOMERS.map((customer) => {
          const sites = SITES.filter((site) => site.customerId === customer.id)
          return (
            <section key={customer.id} className="rounded-lg border border-border bg-card px-4 py-3">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                <h3 className="font-heading text-xl">{customer.name}</h3>
                <p className="text-sm text-muted-foreground">{customer.contract}</p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {customer.contact} · {customer.phone}
              </p>
              <ul className="mt-3 flex flex-col gap-3">
                {sites.map((site) => {
                  const open = jobs.filter(
                    (job) => job.siteId === site.id && job.status !== "done"
                  )
                  return (
                    <li key={site.id} className="border-t border-border pt-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium">
                            {site.name}
                            <span className="font-normal text-muted-foreground">
                              {" "}
                              · {site.city}
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {site.address} · {regionLabel(site.region)}
                          </div>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {open.length === 0 ? "No open work" : `${open.length} open`}
                        </div>
                      </div>
                      <p className="mt-1 text-sm text-foreground/80">{site.access}</p>
                      {open.length > 0 && (
                        <ul className="mt-2 flex flex-col gap-1">
                          {open.map((job) => (
                            <li key={job.id}>
                              <button
                                type="button"
                                onClick={() => onOpen(job.id)}
                                className="text-left text-sm underline-offset-2 hover:underline"
                              >
                                {job.title}
                                <span className="text-muted-foreground"> · {job.priority}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
