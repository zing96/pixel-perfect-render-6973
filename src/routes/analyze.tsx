import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2, Sparkles, ChevronDown } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getAnalysis, generateInsights, type EventRow } from "@/lib/analysis.functions";

export const Route = createFileRoute("/analyze")({
  head: () => ({
    meta: [
      { title: "Pattern Analysis — Seizure Intelligence" },
      {
        name: "description",
        content:
          "AI-supported longitudinal seizure patterns with every finding linked to the exact recorded events behind it.",
      },
      { property: "og:title", content: "Pattern Analysis — Seizure Intelligence" },
      {
        property: "og:description",
        content: "Longitudinal seizure patterns, each backed by linked evidence from the record.",
      },
    ],
  }),
  component: AnalyzePage,
});

const CONFIDENCE_STYLES: Record<string, string> = {
  high: "bg-primary text-primary-foreground",
  moderate: "bg-secondary text-secondary-foreground",
  low: "bg-muted text-muted-foreground",
};

export function formatEventDate(e: Pick<EventRow, "started_at" | "time_known">) {
  const d = new Date(e.started_at);
  const date = d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  if (!e.time_known) return `${date} · time not recorded`;
  return `${date} · ${d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`;
}

function AnalyzePage() {
  const queryClient = useQueryClient();
  const fetchAnalysis = useServerFn(getAnalysis);
  const runAnalysis = useServerFn(generateInsights);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["analysis"],
    queryFn: () => fetchAnalysis(),
  });

  const mutation = useMutation({
    mutationFn: () => runAnalysis(),
    onSuccess: () => {
      setError(null);
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
      queryClient.invalidateQueries({ queryKey: ["report"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const events = data?.events ?? [];
  const eventById = new Map(events.map((e) => [e.id, e]));
  const seizures = events.filter((e) => e.event_type !== "behavioral");
  const predictions = data?.predictions ?? [];
  const hits = predictions.filter((p) => p.outcome === "matched").length;

  return (
    <AppShell
      title="Analyze"
      subtitle={
        data?.patient
          ? `Longitudinal patterns across ${data.patient.name}'s record`
          : "Longitudinal patterns"
      }
      actions={
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {mutation.isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          {mutation.isPending ? "Analyzing…" : "Run analysis"}
        </Button>
      }
    >
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-3">
            <Stat label="Recorded events" value={String(events.length)} />
            <Stat label="Seizure events" value={String(seizures.length)} />
            <Stat
              label="Caregiver calls right"
              value={predictions.length ? `${hits}/${predictions.length}` : "—"}
            />
          </div>

          {error ? (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          {(data?.insights.length ?? 0) === 0 ? (
            <Card>
              <CardContent className="py-10 text-center">
                <p className="text-sm text-muted-foreground">
                  No patterns generated yet. Run the analysis to review the full history and
                  surface patterns, each linked to the events behind it.
                </p>
              </CardContent>
            </Card>
          ) : (
            data?.insights.map((insight) => {
              const open = openId === insight.id;
              return (
                <Card key={insight.id}>
                  <CardHeader className="gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="capitalize">
                        {insight.category}
                      </Badge>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                          CONFIDENCE_STYLES[insight.confidence] ?? CONFIDENCE_STYLES["moderate"]
                        }`}
                      >
                        {insight.confidence} confidence
                      </span>
                      {insight.timeframe ? (
                        <span className="text-xs text-muted-foreground">{insight.timeframe}</span>
                      ) : null}
                    </div>
                    <CardTitle className="text-base font-medium leading-relaxed">
                      {insight.observation}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {insight.limitations ? (
                      <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">What this can't tell us: </span>
                        {insight.limitations}
                      </p>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => setOpenId(open ? null : insight.id)}
                      className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent"
                      aria-expanded={open}
                    >
                      <span>
                        {insight.evidence.length} linked{" "}
                        {insight.evidence.length === 1 ? "event" : "events"}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
                        aria-hidden
                      />
                    </button>

                    {open ? (
                      <ul className="space-y-2">
                        {insight.evidence.length === 0 ? (
                          <li className="text-sm text-muted-foreground">
                            No specific events were cited for this pattern.
                          </li>
                        ) : (
                          insight.evidence.map((ev) => {
                            const event = ev.event_id ? eventById.get(ev.event_id) : undefined;
                            return (
                              <li
                                key={ev.id}
                                className="rounded-md border border-border bg-card px-3 py-2"
                              >
                                <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                  <span>
                                    {event ? formatEventDate(event) : "Event no longer in record"}
                                  </span>
                                  {event?.severity ? (
                                    <Badge variant="secondary" className="capitalize">
                                      {event.severity}
                                    </Badge>
                                  ) : null}
                                </div>
                                {event?.event_type_label ? (
                                  <p className="text-xs text-muted-foreground">
                                    {event.event_type_label}
                                    {event.cluster_position ? ` · ${event.cluster_position} in cluster` : ""}
                                  </p>
                                ) : null}
                                {ev.label ? <p className="mt-1 text-sm">{ev.label}</p> : null}
                                {event?.notes ? (
                                  <p className="mt-1 text-xs text-muted-foreground">{event.notes}</p>
                                ) : null}
                              </li>
                            );
                          })
                        )}
                      </ul>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })
          )}

          <p className="pb-4 text-xs text-muted-foreground">
            These patterns are generated from the recorded history to help you prepare questions for
            your vet. They are not a diagnosis and should never guide medication changes on their own.
          </p>
        </div>
      )}
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card p-3">
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
