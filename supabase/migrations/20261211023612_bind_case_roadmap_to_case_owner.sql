-- Bind persisted case roadmaps to the same case owner, including privileged writes.
-- Reuses the unique (id, owner_id) index created for case analysis jobs.
-- Preserve existing case deletion semantics.
ALTER TABLE public.case_roadmaps
  ADD CONSTRAINT case_roadmaps_case_owner_fkey
  FOREIGN KEY (case_id, owner_id)
  REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
