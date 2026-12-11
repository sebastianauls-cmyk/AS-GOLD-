-- Match the existing case-delete cascade, but prevent cross-owner job bindings.
CREATE UNIQUE INDEX IF NOT EXISTS cases_id_owner_uidx ON public.cases (id, owner_id);
ALTER TABLE public.case_analysis_jobs
  ADD CONSTRAINT case_analysis_jobs_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
