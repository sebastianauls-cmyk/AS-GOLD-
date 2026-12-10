-- Preserve the case and owner of linked assessment history on updates to either row.
-- Retain the existing ON DELETE SET NULL FK and defer this additional check
-- so legitimate deletion/cascades can clear the historical reference.
alter table public.assessments
  add constraint assessments_id_case_owner_key unique (id, case_id, owner_id);
alter table public.assessments
  add constraint assessments_supersedes_case_owner_fkey
  foreign key (supersedes_assessment_id, case_id, owner_id)
  references public.assessments (id, case_id, owner_id)
  deferrable initially deferred;
