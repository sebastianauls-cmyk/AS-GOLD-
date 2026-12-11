-- Preserve ownership bindings when the parent row changes, including privileged writes.
-- The existing single-column client FK retains ON DELETE SET NULL.
ALTER TABLE public.clients
  ADD CONSTRAINT clients_id_owner_key UNIQUE (id, owner_id);
ALTER TABLE public.cases
  ADD CONSTRAINT cases_client_owner_fkey
  FOREIGN KEY (client_id, owner_id) REFERENCES public.clients (id, owner_id)
  DEFERRABLE INITIALLY DEFERRED;
ALTER TABLE public.documents
  ADD CONSTRAINT documents_case_owner_fkey
  FOREIGN KEY (case_id, owner_id) REFERENCES public.cases (id, owner_id)
  ON DELETE CASCADE;
