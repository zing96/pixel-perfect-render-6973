create table public.patients (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  species text default 'Dog',
  breed text,
  sex text,
  date_of_birth date,
  weight_kg numeric,
  baseline_description text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.clusters (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  external_key text,
  started_at timestamptz,
  ended_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  cluster_id uuid references public.clusters(id) on delete set null,
  record_type text not null default 'event',
  event_type text,
  event_type_label text,
  severity text,
  started_at timestamptz not null,
  time_known boolean not null default true,
  ended_at timestamptz,
  duration_seconds integer,
  cluster_position text,
  warning_minutes integer,
  location text,
  recovery text,
  notes text,
  caregiver_summary text,
  status text not null default 'complete',
  source text not null default 'manual',
  raw jsonb,
  created_at timestamptz not null default now()
);
create index events_patient_started_idx on public.events(patient_id, started_at);

create table public.event_observations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  label text not null,
  phase text not null default 'ictal',
  observed_at timestamptz,
  offset_seconds integer,
  origin text not null default 'caregiver',
  detail text
);
create index event_observations_event_idx on public.event_observations(event_id);

create table public.event_timestamps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  marker text not null,
  occurred_at timestamptz not null,
  offset_seconds integer
);

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  name text not null,
  dose numeric,
  unit text,
  frequency text,
  route text,
  start_date date,
  stop_date date,
  is_rescue boolean not null default false,
  observed_effects text,
  adverse_effects text,
  notes text,
  created_at timestamptz not null default now()
);

create table public.medication_changes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  medication_id uuid references public.medications(id) on delete set null,
  medication_name text not null,
  change_date date not null,
  change_type text not null,
  from_dose text,
  to_dose text,
  reason text,
  serum_level text,
  notes text
);

create table public.interventions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  name text not null,
  given_at timestamptz,
  outcome text,
  notes text
);

create table public.caregiver_predictions (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  predicted_at timestamptz not null default now(),
  window_hint text,
  basis text,
  transcript text,
  outcome text not null default 'pending',
  matched_event_id uuid references public.events(id) on delete set null,
  hours_to_event numeric,
  created_at timestamptz not null default now()
);

create table public.recovery_records (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  bucket text,
  minutes integer,
  notes text
);

create table public.veterinary_visits (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  visit_date date not null,
  provider text,
  reason text,
  outcome text,
  notes text
);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  body text not null,
  transcript_raw text,
  origin text not null default 'caregiver',
  created_at timestamptz not null default now()
);

create table public.ai_insights (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  category text not null,
  observation text not null,
  timeframe text,
  confidence text not null default 'moderate',
  limitations text,
  generated_by text not null default 'ai',
  created_at timestamptz not null default now()
);

create table public.ai_evidence (
  id uuid primary key default gen_random_uuid(),
  insight_id uuid not null references public.ai_insights(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  label text
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  title text not null,
  period_start date,
  period_end date,
  content jsonb,
  created_at timestamptz not null default now()
);

create table public.import_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients(id) on delete cascade,
  source_file text,
  source_row_id text,
  status text not null default 'imported',
  event_id uuid references public.events(id) on delete set null,
  flags text[],
  raw jsonb not null,
  created_at timestamptz not null default now()
);

grant select, insert, update, delete on public.patients, public.clusters, public.events,
  public.event_observations, public.event_timestamps, public.medications, public.medication_changes,
  public.interventions, public.caregiver_predictions, public.recovery_records, public.veterinary_visits,
  public.notes, public.ai_insights, public.ai_evidence, public.reports, public.import_records
  to anon, authenticated;
grant all on public.patients, public.clusters, public.events,
  public.event_observations, public.event_timestamps, public.medications, public.medication_changes,
  public.interventions, public.caregiver_predictions, public.recovery_records, public.veterinary_visits,
  public.notes, public.ai_insights, public.ai_evidence, public.reports, public.import_records
  to service_role;

alter table public.patients enable row level security;
alter table public.clusters enable row level security;
alter table public.events enable row level security;
alter table public.event_observations enable row level security;
alter table public.event_timestamps enable row level security;
alter table public.medications enable row level security;
alter table public.medication_changes enable row level security;
alter table public.interventions enable row level security;
alter table public.caregiver_predictions enable row level security;
alter table public.recovery_records enable row level security;
alter table public.veterinary_visits enable row level security;
alter table public.notes enable row level security;
alter table public.ai_insights enable row level security;
alter table public.ai_evidence enable row level security;
alter table public.reports enable row level security;
alter table public.import_records enable row level security;

do $$
declare t text;
begin
  foreach t in array array['patients','clusters','events','event_observations','event_timestamps',
    'medications','medication_changes','interventions','caregiver_predictions','recovery_records',
    'veterinary_visits','notes','ai_insights','ai_evidence','reports','import_records']
  loop
    execute format('create policy "open read %1$s" on public.%1$I for select using (true)', t);
    execute format('create policy "open write %1$s" on public.%1$I for insert with check (true)', t);
    execute format('create policy "open update %1$s" on public.%1$I for update using (true) with check (true)', t);
    execute format('create policy "open delete %1$s" on public.%1$I for delete using (true)', t);
  end loop;
end $$;