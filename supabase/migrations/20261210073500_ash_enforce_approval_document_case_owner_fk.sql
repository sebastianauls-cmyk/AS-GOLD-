-- Preserve the existing approval/source-case invariant from both sides of the relationship.
-- Keep the existing document_id FK (ON DELETE SET NULL), whose update invalidates approvals.
-- A deferred NO ACTION check allows that existing deletion path to complete before validation.
alter table public.documents
  add constraint documents_id_case_owner_key unique (id, case_id, owner_id);

alter table public.approvals
  add constraint approvals_document_case_owner_fkey
  foreign key (document_id, case_id, owner_id)
  references public.documents (id, case_id, owner_id)
  on update no action on delete no action
  deferrable initially deferred;
