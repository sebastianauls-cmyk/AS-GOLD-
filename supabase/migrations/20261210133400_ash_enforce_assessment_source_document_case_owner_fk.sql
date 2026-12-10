-- Preserve assessment source provenance when a document is reassigned.
-- Existing source_document_id FK remains ON DELETE SET NULL.
-- Deferred NO ACTION allows that existing deletion path to complete.
alter table public.assessments
  add constraint assessments_source_document_case_owner_fkey
  foreign key (source_document_id, case_id, owner_id)
  references public.documents (id, case_id, owner_id)
  on update no action on delete no action
  deferrable initially deferred;
