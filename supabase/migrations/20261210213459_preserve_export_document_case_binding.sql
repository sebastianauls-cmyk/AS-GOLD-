-- Production migrations 20261210213459 and 20261210213531, combined in source
-- to deploy the integrity fix and its cascade regression fix together.
-- Keep export metadata bound to its document's case and owner, including after document moves.
-- The existing nullable references and ON DELETE SET NULL actions remain unchanged.
alter table public.exports
  add constraint exports_document_case_owner_fkey
  foreign key (document_id, case_id, owner_id)
  references public.documents (id, case_id, owner_id)
  deferrable initially deferred;

-- A case deletion can cascade through documents before clearing exports.case_id.
-- Existing immediate foreign keys reject missing references on direct writes.
-- The ownership trigger must not reject an intermediate FK cascade state.
create or replace function private.gold_validate_export_owned_relation()
returns trigger language plpgsql security definer set search_path to '' as $function$
begin
  if new.case_id is not null
     and not exists (
       select 1 from public.cases c where c.id = new.case_id and c.owner_id = new.owner_id
     ) then
    raise exception using errcode = '23503', message = 'Export case does not belong to row owner';
  end if;
  if new.document_id is not null
     and exists (select 1 from public.documents d where d.id = new.document_id)
     and not exists (
       select 1 from public.documents d where d.id = new.document_id and d.owner_id = new.owner_id
         and (new.case_id is null or d.case_id = new.case_id)
     ) then
    raise exception using errcode = '23503', message = 'Export document does not belong to row owner or export case';
  end if;
  return new;
end;
$function$;
