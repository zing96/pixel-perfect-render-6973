import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { EventRow } from "@/lib/analysis.functions";

function serverClient() {
  return createClient<Database>(
    process.env["SUPABASE_URL"]!,
    process.env["SUPABASE_PUBLISHABLE_KEYS"]?.split(",")[0] ??
      process.env["SUPABASE_PUBLISHABLE_KEY"]!,
    { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
  );
}

const EVENT_FIELDS =
  "id,record_type,event_type,event_type_label,severity,started_at,time_known,duration_seconds,cluster_position,notes,caregiver_summary,recovery";

export type HomePayload = {
  patient: { id: string; name: string; breed: string | null; species: string | null } | null;
  events: EventRow[];
  totalEvents: number;
  insightCount: number;
  activeEvent: { id: string; started_at: string } | null;
};

export const getHome = createServerFn({ method: "GET" }).handler(
  async (): Promise<HomePayload> => {
    const supabase = serverClient();
    const { data: patient } = await supabase
      .from("patients")
      .select("id,name,breed,species")
      .limit(1)
      .maybeSingle();

    if (!patient)
      return { patient: null, events: [], totalEvents: 0, insightCount: 0, activeEvent: null };

    const [{ data: events }, { count: totalEvents }, { count: insightCount }, { data: active }] =
      await Promise.all([
        supabase
          .from("events")
          .select(EVENT_FIELDS)
          .eq("patient_id", patient.id)
          .order("started_at", { ascending: false })
          .limit(15),
        supabase
          .from("events")
          .select("id", { count: "exact", head: true })
          .eq("patient_id", patient.id),
        supabase
          .from("ai_insights")
          .select("id", { count: "exact", head: true })
          .eq("patient_id", patient.id),
        supabase
          .from("events")
          .select("id,started_at")
          .eq("patient_id", patient.id)
          .eq("status", "recording")
          .order("started_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    return {
      patient,
      events: (events ?? []) as EventRow[],
      totalEvents: totalEvents ?? 0,
      insightCount: insightCount ?? 0,
      activeEvent: (active ?? null) as HomePayload["activeEvent"],
    };
  },
);

/** One tap: immediately opens a timed event record. */
export const startEvent = createServerFn({ method: "POST" }).handler(async () => {
  const supabase = serverClient();
  const { data: patient } = await supabase.from("patients").select("id").limit(1).maybeSingle();
  if (!patient) throw new Error("No pet on file yet.");

  const { data: existing } = await supabase
    .from("events")
    .select("id,started_at")
    .eq("patient_id", patient.id)
    .eq("status", "recording")
    .limit(1)
    .maybeSingle();
  if (existing) return existing as { id: string; started_at: string };

  const { data, error } = await supabase
    .from("events")
    .insert({
      patient_id: patient.id,
      record_type: "event",
      event_type: "unclassified",
      event_type_label: "Event in progress",
      started_at: new Date().toISOString(),
      time_known: true,
      status: "recording",
      source: "one_tap",
    })
    .select("id,started_at")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not start the recording.");
  return data;
});

export const stopEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const supabase = serverClient();
    const { data: row } = await supabase
      .from("events")
      .select("started_at")
      .eq("id", data.id)
      .maybeSingle();
    if (!row) throw new Error("That recording is no longer on file.");
    const endedAt = new Date();
    const seconds = Math.max(
      1,
      Math.round((endedAt.getTime() - new Date(row.started_at).getTime()) / 1000),
    );
    const { error } = await supabase
      .from("events")
      .update({
        ended_at: endedAt.toISOString(),
        duration_seconds: seconds,
        status: "awaiting_detail",
        event_type_label: "Seizure (unclassified)",
      })
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { id: data.id, duration_seconds: seconds };
  });

export const updateEventDetail = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        severity: z.enum(["mild", "moderate", "severe"]).nullable().optional(),
        event_type: z.enum(["generalized", "focal", "behavioral"]).nullable().optional(),
        notes: z.string().max(2000).nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const supabase = serverClient();
    const patch: Database["public"]["Tables"]["events"]["Update"] = { status: "complete" };
    if (data.severity !== undefined) patch["severity"] = data.severity;
    if (data.notes !== undefined) patch["notes"] = data.notes;
    if (data.event_type) {
      patch["event_type"] = data.event_type;
      patch["event_type_label"] =
        data.event_type === "generalized"
          ? "Generalized seizure"
          : data.event_type === "focal"
            ? "Focal seizure"
            : "Behavioral observation";
    }
    const { error } = await supabase.from("events").update(patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
