import { createServerFn } from "@tanstack/react-start";
import { EVENT_TIME_ZONE, formatEventDate } from "@/lib/event-dates";

async function serverClient() {
  // Admin client: all table access is server-side only; the tables are locked
  // down at the database level so no anon/public access is possible.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export type EventRow = {
  id: string;
  record_type: string;
  event_type: string | null;
  event_type_label: string | null;
  severity: string | null;
  started_at: string;
  time_known: boolean;
  duration_seconds: number | null;
  cluster_position: string | null;
  notes: string | null;
  caregiver_summary: string | null;
  recovery: string | null;
};

export type InsightRow = {
  id: string;
  category: string;
  observation: string;
  timeframe: string | null;
  confidence: string;
  limitations: string | null;
  created_at: string;
  evidence: { id: string; label: string | null; event_id: string | null }[];
};

export type AnalysisPayload = {
  patient: { id: string; name: string; slug: string; breed: string | null } | null;
  events: EventRow[];
  insights: InsightRow[];
  predictions: {
    id: string;
    predicted_at: string;
    window_hint: string | null;
    transcript: string | null;
    outcome: string;
    hours_to_event: number | null;
  }[];
};

const EVENT_FIELDS =
  "id,record_type,event_type,event_type_label,severity,started_at,time_known,duration_seconds,cluster_position,notes,caregiver_summary,recovery";

export const getAnalysis = createServerFn({ method: "GET" }).handler(
  async (): Promise<AnalysisPayload> => {
    const supabase = await serverClient();
    const { data: patient } = await supabase
      .from("patients")
      .select("id,name,slug,breed")
      .limit(1)
      .maybeSingle();

    if (!patient) return { patient: null, events: [], insights: [], predictions: [] };

    const [{ data: events }, { data: insights }, { data: predictions }] = await Promise.all([
      supabase
        .from("events")
        .select(EVENT_FIELDS)
        .eq("patient_id", patient.id)
        .order("started_at", { ascending: false }),
      supabase
        .from("ai_insights")
        .select("id,category,observation,timeframe,confidence,limitations,created_at,ai_evidence(id,label,event_id)")
        .eq("patient_id", patient.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("caregiver_predictions")
        .select("id,predicted_at,window_hint,transcript,outcome,hours_to_event")
        .eq("patient_id", patient.id)
        .order("predicted_at", { ascending: false }),
    ]);

    return {
      patient,
      events: (events ?? []) as EventRow[],
      insights: ((insights ?? []) as any[]).map((i) => ({
        id: i.id,
        category: i.category,
        observation: i.observation,
        timeframe: i.timeframe,
        confidence: i.confidence,
        limitations: i.limitations,
        created_at: i.created_at,
        evidence: i.ai_evidence ?? [],
      })),
      predictions: (predictions ?? []) as AnalysisPayload["predictions"],
    };
  },
);

export type ReportPayload = AnalysisPayload & {
  medications: {
    id: string;
    name: string;
    dose: number | null;
    unit: string | null;
    frequency: string | null;
    is_rescue: boolean;
    start_date: string | null;
    stop_date: string | null;
    observed_effects: string | null;
  }[];
  medicationChanges: {
    id: string;
    medication_name: string;
    change_date: string;
    change_type: string;
    from_dose: string | null;
    to_dose: string | null;
    reason: string | null;
  }[];
  visits: {
    id: string;
    visit_date: string;
    provider: string | null;
    reason: string | null;
    outcome: string | null;
  }[];
};

export const getReport = createServerFn({ method: "GET" }).handler(
  async (): Promise<ReportPayload> => {
    const base = await getAnalysis();
    if (!base.patient) return { ...base, medications: [], medicationChanges: [], visits: [] };
    const supabase = await serverClient();
    const [{ data: medications }, { data: medicationChanges }, { data: visits }] =
      await Promise.all([
        supabase
          .from("medications")
          .select("id,name,dose,unit,frequency,is_rescue,start_date,stop_date,observed_effects")
          .eq("patient_id", base.patient.id),
        supabase
          .from("medication_changes")
          .select("id,medication_name,change_date,change_type,from_dose,to_dose,reason")
          .eq("patient_id", base.patient.id)
          .order("change_date", { ascending: false }),
        supabase
          .from("veterinary_visits")
          .select("id,visit_date,provider,reason,outcome")
          .eq("patient_id", base.patient.id)
          .order("visit_date", { ascending: false }),
      ]);
    return {
      ...base,
      medications: (medications ?? []) as ReportPayload["medications"],
      medicationChanges: (medicationChanges ?? []) as ReportPayload["medicationChanges"],
      visits: (visits ?? []) as ReportPayload["visits"],
    };
  },
);

export const generateInsights = createServerFn({ method: "POST" }).handler(async () => {
  const supabase = await serverClient();
  const { data: patient } = await supabase
    .from("patients")
    .select("id,name,species,breed,baseline_description")
    .limit(1)
    .maybeSingle();
  if (!patient) throw new Error("No patient found");

  const { data: events } = await supabase
    .from("events")
    .select(EVENT_FIELDS)
    .eq("patient_id", patient.id)
    .order("started_at", { ascending: true });

  const { data: predictions } = await supabase
    .from("caregiver_predictions")
    .select("predicted_at,window_hint,transcript,outcome,hours_to_event")
    .eq("patient_id", patient.id);

  const rows = (events ?? []).map((e: any) => ({
    id: e.id,
    date: e.time_known ? formatEventDate(e) : e.started_at.slice(0, 10),
    time_known: e.time_known,
    timezone: e.time_known ? EVENT_TIME_ZONE : "date only", 
    type: e.event_type_label ?? e.event_type,
    severity: e.severity,
    cluster: e.cluster_position,
    recovery: e.recovery,
    notes: [e.caregiver_summary, e.notes].filter(Boolean).join(" | ").slice(0, 400),
  }));

  const prompt = `You are a veterinary data analyst supporting a caregiver of ${patient.name} (${patient.species ?? "animal"}${patient.breed ? `, ${patient.breed}` : ""}).
Below is the complete longitudinal record of seizure and related events as JSON.
Identify 4 to 7 genuine longitudinal patterns. Be conservative: never diagnose, never recommend medication changes, and always state what the data cannot tell us.
Every insight MUST cite the specific event ids it is based on.

Categories to consider: timing/seasonality, clustering, severity trend, medication correlation, caregiver prediction accuracy, recovery patterns, data quality.

Return ONLY JSON of this shape:
{"insights":[{"category":"string","observation":"1-3 sentence plain-language finding","timeframe":"e.g. Jan 2026 - Aug 2026","confidence":"low|moderate|high","limitations":"what this cannot prove","evidence":[{"event_id":"uuid","label":"short reason this event supports the finding"}]}]}

EVENTS:
${JSON.stringify(rows)}

CAREGIVER PREDICTIONS:
${JSON.stringify(predictions ?? [])}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env["LOVABLE_API_KEY"]}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    }),
  });

  if (res.status === 429) throw new Error("Rate limit reached. Try again in a moment.");
  if (res.status === 402) throw new Error("AI credits exhausted.");
  if (!res.ok) throw new Error(`AI request failed (${res.status})`);

  const json: any = await res.json();
  const content = json?.choices?.[0]?.message?.content ?? "{}";
  let parsed: any;
  try {
    parsed = JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*\}/);
    parsed = match ? JSON.parse(match[0]) : { insights: [] };
  }

  const validIds = new Set(rows.map((r) => r.id));
  const insights = (parsed.insights ?? []).slice(0, 8);
  if (insights.length === 0) throw new Error("The analysis returned no patterns.");

  await supabase.from("ai_insights").delete().eq("patient_id", patient.id);

  for (const ins of insights) {
    const { data: inserted, error } = await supabase
      .from("ai_insights")
      .insert({
        patient_id: patient.id,
        category: String(ins.category ?? "pattern").slice(0, 80),
        observation: String(ins.observation ?? ""),
        timeframe: ins.timeframe ? String(ins.timeframe) : null,
        confidence: ["low", "moderate", "high"].includes(ins.confidence) ? ins.confidence : "moderate",
        limitations: ins.limitations ? String(ins.limitations) : null,
        generated_by: "ai",
      })
      .select("id")
      .single();
    if (error || !inserted) continue;

    const evidence = (ins.evidence ?? [])
      .filter((ev: any) => validIds.has(ev?.event_id))
      .slice(0, 12)
      .map((ev: any) => ({
        insight_id: inserted.id,
        event_id: ev.event_id as string,
        label: ev.label ? String(ev.label).slice(0, 240) : null,
      }));
    if (evidence.length) await supabase.from("ai_evidence").insert(evidence);
  }

  return { count: insights.length };
});
