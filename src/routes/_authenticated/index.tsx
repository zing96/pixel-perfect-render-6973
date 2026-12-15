import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Activity, FileText, Loader2, Square } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { getHome, startEvent, stopEvent, updateEventDetail } from "@/lib/home.functions";
import { formatClockTime, formatEventDate } from "@/lib/event-dates";

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { title: "Home — Seizure Intelligence for Pets" },
      {
        name: "description",
        content:
          "One tap records a seizure with a live timer, then shows your pet's current status and recent event history.",
      },
      { property: "og:title", content: "Seizure Intelligence for Pets" },
      {
        property: "og:description",
        content: "One-tap emergency seizure logging, current status and full event history.",
      },
    ],
  }),
  component: HomePage,
});

function elapsed(fromIso: string, now: number) {
  const s = Math.max(0, Math.floor((now - new Date(fromIso).getTime()) / 1000));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function daysSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
}

const SEVERITIES = ["mild", "moderate", "severe"] as const;
const TYPES = [
  { value: "generalized", label: "Generalized" },
  { value: "focal", label: "Focal" },
  { value: "behavioral", label: "Behavioral" },
] as const;

function HomePage() {
  const queryClient = useQueryClient();
  const fetchHome = useServerFn(getHome);
  const begin = useServerFn(startEvent);
  const end = useServerFn(stopEvent);
  const saveDetail = useServerFn(updateEventDetail);

  const { data, isLoading } = useQuery({ queryKey: ["home"], queryFn: () => fetchHome() });

  const [active, setActive] = useState<{ id: string; started_at: string } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingDuration, setPendingDuration] = useState<number | null>(null);
  const [severity, setSeverity] = useState<string | null>(null);
  const [type, setType] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const adopted = useRef(false);

  useEffect(() => {
    if (!adopted.current && data?.activeEvent) {
      adopted.current = true;
      setActive(data.activeEvent);
    }
  }, [data?.activeEvent]);

  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);

  const startMutation = useMutation({
    mutationFn: () => begin(),
    onSuccess: (row) => {
      setError(null);
      setNow(Date.now());
      setActive(row);
    },
    onError: (e: Error) => setError(e.message),
  });

  const stopMutation = useMutation({
    mutationFn: (id: string) => end({ data: { id } }),
    onSuccess: (res) => {
      setActive(null);
      setPendingId(res.id);
      setPendingDuration(res.duration_seconds);
      queryClient.invalidateQueries({ queryKey: ["home"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const detailMutation = useMutation({
    mutationFn: (id: string) =>
      saveDetail({
        data: {
          id,
          severity: (severity as "mild" | "moderate" | "severe" | null) ?? null,
          event_type: (type as "generalized" | "focal" | "behavioral" | null) ?? null,
          notes: notes.trim() ? notes.trim() : null,
        },
      }),
    onSuccess: () => {
      setPendingId(null);
      setPendingDuration(null);
      setSeverity(null);
      setType(null);
      setNotes("");
      queryClient.invalidateQueries({ queryKey: ["home"] });
      queryClient.invalidateQueries({ queryKey: ["analysis"] });
      queryClient.invalidateQueries({ queryKey: ["report"] });
    },
    onError: (e: Error) => setError(e.message),
  });

  const events = data?.events ?? [];
  const lastEvent = events.find((e) => e.event_type !== "behavioral") ?? events[0];

  return (
    <AppShell
      title={data?.patient ? data.patient.name : "Home"}
      subtitle={
        data?.patient
          ? [data.patient.breed, data.patient.species].filter(Boolean).join(" · ") || undefined
          : "Seizure record"
      }
    >
      <div className="space-y-6">
        {error ? (
          <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        {/* One-tap recorder */}
        <section className="rounded-2xl border border-border bg-card p-5 text-center">
          {active ? (
            <div className="space-y-4">
              <p className="text-sm font-medium text-destructive">Recording now</p>
              <p className="text-6xl font-semibold tabular-nums tracking-tight">
                {elapsed(active.started_at, now)}
              </p>
              <p className="text-xs text-muted-foreground">
                Started {formatClockTime(active.started_at)} Central. Stay with your pet — you can
                add details after.
              </p>
              <Button
                size="lg"
                variant="destructive"
                className="h-16 w-full rounded-xl text-lg"
                onClick={() => stopMutation.mutate(active.id)}
                disabled={stopMutation.isPending}
              >
                {stopMutation.isPending ? (
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                ) : (
                  <Square className="mr-2 h-5 w-5 fill-current" />
                )}
                It stopped
              </Button>
            </div>
          ) : pendingId ? (
            <div className="space-y-4 text-left">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Event recorded</p>
                <p className="text-4xl font-semibold tabular-nums">
                  {pendingDuration != null
                    ? `${Math.floor(pendingDuration / 60)}m ${pendingDuration % 60}s`
                    : "—"}
                </p>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Severity
                </p>
                <div className="flex gap-2">
                  {SEVERITIES.map((s) => (
                    <Button
                      key={s}
                      type="button"
                      variant={severity === s ? "default" : "outline"}
                      className="flex-1 capitalize"
                      onClick={() => setSeverity(severity === s ? null : s)}
                    >
                      {s}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Type
                </p>
                <div className="flex gap-2">
                  {TYPES.map((t) => (
                    <Button
                      key={t.value}
                      type="button"
                      variant={type === t.value ? "default" : "outline"}
                      className="flex-1"
                      onClick={() => setType(type === t.value ? null : t.value)}
                    >
                      {t.label}
                    </Button>
                  ))}
                </div>
              </div>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What did you see? Warning signs, recovery, anything unusual."
                rows={3}
              />
              <Button
                className="w-full"
                onClick={() => detailMutation.mutate(pendingId)}
                disabled={detailMutation.isPending}
              >
                {detailMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Save details
              </Button>
              <button
                type="button"
                className="w-full text-xs text-muted-foreground underline"
                onClick={() => {
                  setPendingId(null);
                  setPendingDuration(null);
                }}
              >
                Skip for now — the timing is already saved
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <Button
                size="lg"
                variant="destructive"
                className="h-28 w-full rounded-2xl text-2xl font-semibold tracking-wide"
                onClick={() => startMutation.mutate()}
                disabled={startMutation.isPending}
              >
                {startMutation.isPending ? (
                  <Loader2 className="mr-2 h-6 w-6 animate-spin" />
                ) : null}
                EVENT
              </Button>
              <p className="text-xs text-muted-foreground">
                One tap starts the timer immediately. Details can wait until it's over.
              </p>
            </div>
          )}
        </section>

        {/* Status */}
        {isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <div className="grid grid-cols-3 gap-3">
            <Stat
              label="Days since last event"
              value={lastEvent ? String(daysSince(lastEvent.started_at)) : "—"}
            />
            <Stat label="Events on record" value={String(data?.totalEvents ?? 0)} />
            <Stat label="Patterns found" value={String(data?.insightCount ?? 0)} />
          </div>
        )}

        {/* Links */}
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/analyze"
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-accent"
          >
            <Activity className="h-5 w-5 text-primary" aria-hidden />
            <div>
              <p className="text-sm font-medium">Analyze</p>
              <p className="text-xs text-muted-foreground">Patterns with evidence</p>
            </div>
          </Link>
          <Link
            to="/reports"
            className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:bg-accent"
          >
            <FileText className="h-5 w-5 text-primary" aria-hidden />
            <div>
              <p className="text-sm font-medium">Vet report</p>
              <p className="text-xs text-muted-foreground">Printable summary</p>
            </div>
          </Link>
        </div>

        {/* Timeline */}
        <section className="space-y-3">
          <h2 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Recent history
          </h2>
          {isLoading ? (
            <Skeleton className="h-48 w-full" />
          ) : events.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                Nothing recorded yet. The button above starts the first record.
              </CardContent>
            </Card>
          ) : (
            <ol className="space-y-2">
              {events.map((e) => (
                <li key={e.id} className="rounded-xl border border-border bg-card px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium">{formatEventDate(e)}</span>
                    {e.severity ? (
                      <Badge variant="secondary" className="capitalize">
                        {e.severity}
                      </Badge>
                    ) : null}
                    {e.cluster_position ? (
                      <Badge variant="outline">{e.cluster_position} in cluster</Badge>
                    ) : null}
                  </div>
                  {e.event_type_label ? (
                    <p className="text-xs text-muted-foreground">{e.event_type_label}</p>
                  ) : null}
                  {e.duration_seconds ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      Lasted {Math.floor(e.duration_seconds / 60)}m {e.duration_seconds % 60}s
                    </p>
                  ) : null}
                  {e.caregiver_summary ?? e.notes ? (
                    <p className="mt-1 text-sm">{e.caregiver_summary ?? e.notes}</p>
                  ) : null}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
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
