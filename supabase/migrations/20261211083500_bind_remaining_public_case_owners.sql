-- Protect fall-bound records on both forward and reverse owner changes.
-- Keep existing export case deletion semantics (case_id becomes NULL).
ALTER TABLE public.source_status
  ADD CONSTRAINT source_status_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
ALTER TABLE public.approvals
  ADD CONSTRAINT approvals_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
ALTER TABLE public.assessments
  ADD CONSTRAINT assessments_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
ALTER TABLE public.exports
  ADD CONSTRAINT exports_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public.legal_comparisons
  ADD CONSTRAINT legal_comparisons_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
ALTER TABLE public.case_email_events
  ADD CONSTRAINT case_email_events_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
