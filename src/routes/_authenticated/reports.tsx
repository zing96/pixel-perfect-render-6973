import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Printer } from "lucide-react";
import { useEffect, useState } from "react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getReport } from "@/lib/analysis.functions";
import { eventMonthKey, formatEventDate, formatEventMonth, fullMonthRange } from "@/lib/event-dates";

export const Route = createFileRoute("/_authenticated/reports")({
  validateSearch: (search: Record<string, unknown>): { print?: boolean } => {
    const print = search["print"] === 1 || search["print"] === "1" || search["print"] === true;
    return print ? { print: true } : {};
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Veterinary Summary Report — Seizure Intelligence" },
      {
        name: "description",
        content:
          "A printable veterinary summary of seizure frequency, severity, clusters, medication history and observed patterns.",
      },
      { property: "og:title", content: "Veterinary Summary Report" },
      {
        property: "og:description",
        content: "Printable seizure history summary prepared for your veterinary appointment.",
      },
    ],
  }),
  component: ReportPage,
});

function ReportPage() {
  const fetchReport = useServerFn(getReport);
  const { print: printRequested } = Route.useSearch();
  const [printError, setPrintError] = useState<string | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ["report"], queryFn: () => fetchReport() });

  useEffect(() => {
    if (!printRequested || isLoading || !data) return;
    const timer = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(timer);
  }, [printRequested, isLoading, data]);

  function openPrintView() {
    setPrintError(null);
    const printWindow = window.open("/reports?print=1", "_blank");
    if (!printWindow) {
      setPrintError("Your browser blocked the print tab. Allow pop-ups for this site, then try again.");
      return;
    }
    printWindow.opener = null;
  }

  const events = data?.events ?? [];
  const seizures = events.filter((e) => e.event_type !== "behavioral");
  const byMonth = new Map<string, number>();
  seizures.forEach((event) => {
    const month = eventMonthKey(event);
    byMonth.set(month, (byMonth.get(month) ?? 0) + 1);
  });
  const months = fullMonthRange(byMonth);
  const peak = Math.max(1, ...months.map(([, n]) => n));
  const severe = seizures.filter((e) => e.severity === "severe").length;
  const clustered = seizures.filter((e) => e.cluster_position).length;
  const first = seizures[seizures.length - 1];
  const last = seizures[0];

  return (
    <AppShell
      title="Veterinary summary"
      subtitle={data?.patient ? `${data.patient.name}${data.patient.breed ? ` · ${data.patient.breed}` : ""}` : undefined}
      actions={
        <Button variant="outline" onClick={openPrintView}>
          <Printer className="mr-2 h-4 w-4" /> Print
        </Button>
      }
    >
      {printError ? (
        <p role="alert" className="mb-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {printError}
        </p>
      ) : null}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Overview</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <Field label="Seizure events" value={String(seizures.length)} />
              <Field label="Severe events" value={String(severe)} />
              <Field label="Events in clusters" value={String(clustered)} />
              <Field
                label="Record covers"
                value={
                  first && last
                    ? `${formatEventMonth(first)} – ${formatEventMonth(last)}`
                    : "—"
                }
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Events per month</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {months.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events recorded.</p>
              ) : (
                months.map(([m, n]) => (
                  <div key={m} className="flex items-center gap-3 text-sm">
                    <span className="w-20 shrink-0 tabular-nums text-muted-foreground">{m}</span>
                    <div className="h-3 flex-1 rounded-full bg-muted">
                      <div
                        className={`h-3 rounded-full ${n >= 3 ? "bg-red-600 print:bg-red-600" : "bg-primary"}`}
                        style={{ width: `${(n / peak) * 100}%` }}
                      />
                    </div>
                    <span className="w-6 text-right tabular-nums">{n}</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Current medications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              {(data?.medications.length ?? 0) === 0 ? (
                <p className="text-muted-foreground">No medications recorded yet.</p>
              ) : (
                data?.medications.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium">{m.name}</span>
                    <span className="text-muted-foreground">
                      {[m.dose ? `${m.dose}${m.unit ?? ""}` : null, m.frequency].filter(Boolean).join(" · ")}
                    </span>
                    {m.is_rescue ? <Badge variant="secondary">Rescue</Badge> : null}
                  </div>
                ))
              )}
              {(data?.medicationChanges.length ?? 0) > 0 ? (
                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Dose history
                  </p>
                  {data?.medicationChanges.map((c) => (
                    <p key={c.id} className="text-sm">
                      <span className="tabular-nums text-muted-foreground">{c.change_date}</span>{" "}
                      — {c.medication_name}: {c.change_type}
                      {c.from_dose || c.to_dose ? ` (${c.from_dose ?? "?"} → ${c.to_dose ?? "?"})` : ""}
                      {c.reason ? ` · ${c.reason}` : ""}
                    </p>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Observed patterns</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              {(data?.insights.length ?? 0) === 0 ? (
                <p className="text-muted-foreground">
                  Run the analysis on the Analyze screen to include patterns here.
                </p>
              ) : (
                data?.insights.map((i) => (
                  <div key={i.id} className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="capitalize">{i.category}</Badge>
                      <span className="text-xs capitalize text-muted-foreground">
                        {i.confidence} confidence
                        {i.timeframe ? ` · ${i.timeframe}` : ""}
                      </span>
                    </div>
                    <p>{i.observation}</p>
                    {i.limitations ? (
                      <p className="text-xs text-muted-foreground">Limits: {i.limitations}</p>
                    ) : null}
                    <p className="text-xs text-muted-foreground">
                      Based on {i.evidence.length} recorded {i.evidence.length === 1 ? "event" : "events"}.
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Recent events</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {seizures.slice(0, 15).map((e) => (
                <div key={e.id} className="border-b border-border pb-2 last:border-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{formatEventDate(e)}</span>
                    {e.severity ? (
                      <Badge variant="secondary" className="capitalize">{e.severity}</Badge>
                    ) : null}
                    {e.cluster_position ? (
                      <span className="text-xs text-muted-foreground">{e.cluster_position} in cluster</span>
                    ) : null}
                  </div>
                  {e.notes ? <p className="text-xs text-muted-foreground">{e.notes}</p> : null}
                </div>
              ))}
            </CardContent>
          </Card>

          {(data?.visits.length ?? 0) > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Veterinary visits</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {data?.visits.map((v) => (
                  <p key={v.id}>
                    <span className="tabular-nums text-muted-foreground">{v.visit_date}</span> —{" "}
                    {[v.provider, v.reason, v.outcome].filter(Boolean).join(" · ")}
                  </p>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <p className="pb-4 text-xs text-muted-foreground">
            Prepared from caregiver-recorded observations. Times marked "time not recorded" were
            logged without a clock time and are shown by date only.
          </p>
        </div>
      )}
    </AppShell>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}
