-- Preserve the job/roadmap binding also when a persisted roadmap is updated.
-- Keep the existing single-column FK's ON DELETE SET NULL behavior.
ALTER TABLE public.case_roadmaps
  ADD CONSTRAINT case_roadmaps_id_case_owner_key UNIQUE (id, case_id, owner_id);
ALTER TABLE public.case_analysis_jobs
  ADD CONSTRAINT case_analysis_jobs_roadmap_case_owner_fkey
  FOREIGN KEY (roadmap_id, case_id, owner_id)
  REFERENCES public.case_roadmaps (id, case_id, owner_id)
  DEFERRABLE INITIALLY DEFERRED;
