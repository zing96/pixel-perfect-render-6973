CREATE TABLE public.patient_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
  user_id uuid,
  email text,
  CHECK (num_nonnulls(user_id, email) = 1),
  UNIQUE (patient_id, user_id),
  UNIQUE (patient_id, email)
);
CREATE INDEX patient_access_user_idx ON public.patient_access(user_id, patient_id);
CREATE INDEX patient_access_email_idx ON public.patient_access(lower(email), patient_id);
GRANT SELECT ON public.patient_access TO authenticated;
GRANT ALL ON public.patient_access TO service_role;
ALTER TABLE public.patient_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own household access" ON public.patient_access FOR SELECT TO authenticated
USING (user_id = (SELECT auth.uid()) OR ((SELECT auth.uid()) IS NOT NULL AND lower(email) = lower((SELECT auth.jwt())->>'email')));
INSERT INTO public.patient_access(patient_id, email)
SELECT id, 'gavin.zingsheim@gmail.com' FROM public.patients WHERE id = '085e800b-cdc1-4dc0-9bd6-e859af8288ac';
DO $$
DECLARE t text; p record; scope text;
BEGIN
  FOREACH t IN ARRAY ARRAY['patients','clusters','events','event_observations','event_timestamps','medications','medication_changes','interventions','caregiver_predictions','recovery_records','veterinary_visits','notes','ai_insights','ai_evidence','reports','import_records'] LOOP
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, public', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF t = 'patients' THEN
      scope := 'id IN (SELECT patient_id FROM public.patient_access)';
    ELSIF t IN ('event_observations','event_timestamps','recovery_records') THEN
      scope := 'event_id IN (SELECT id FROM public.events)';
    ELSIF t = 'ai_evidence' THEN
      scope := 'insight_id IN (SELECT id FROM public.ai_insights) AND (event_id IS NULL OR EXISTS (SELECT 1 FROM public.events e JOIN public.ai_insights i ON i.patient_id = e.patient_id WHERE e.id = ai_evidence.event_id AND i.id = ai_evidence.insight_id))';
    ELSE
      scope := 'patient_id IN (SELECT patient_id FROM public.patient_access)';
      IF t = 'events' THEN
        scope := scope || ' AND (cluster_id IS NULL OR EXISTS (SELECT 1 FROM public.clusters c WHERE c.id = events.cluster_id AND c.patient_id = events.patient_id))';
      ELSIF t = 'medication_changes' THEN
        scope := scope || ' AND (medication_id IS NULL OR EXISTS (SELECT 1 FROM public.medications m WHERE m.id = medication_changes.medication_id AND m.patient_id = medication_changes.patient_id))';
      ELSIF t IN ('interventions','notes','import_records') THEN
        scope := scope || format(' AND (event_id IS NULL OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = %1$I.event_id AND e.patient_id = %1$I.patient_id))', t);
      ELSIF t = 'caregiver_predictions' THEN
        scope := scope || ' AND (matched_event_id IS NULL OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = caregiver_predictions.matched_event_id AND e.patient_id = caregiver_predictions.patient_id))';
      END IF;
    END IF;
    EXECUTE format('CREATE POLICY "Household read" ON public.%I FOR SELECT TO authenticated USING (%s)', t, scope);
    EXECUTE format('CREATE POLICY "Household insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (%s)', t, scope);
    EXECUTE format('CREATE POLICY "Household update" ON public.%I FOR UPDATE TO authenticated USING (%s) WITH CHECK (%s)', t, scope, scope);
    EXECUTE format('CREATE POLICY "Household delete" ON public.%I FOR DELETE TO authenticated USING (%s)', t, scope);
  END LOOP;
END $$;