-- Enforce finite document quotas across multi-row and concurrent inserts.
-- VOLATILE obtains a fresh snapshot for each row; serialize limited accounts.
create or replace function private.gold_document_upload_allowed()
returns boolean
language plpgsql
volatile security definer
set search_path to ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_access private.user_access%rowtype;
  v_permissions jsonb;
  v_limit integer;
begin
  if v_uid is null or not private.gold_access_active() then return false; end if;
  select * into v_access
  from private.user_access
  where user_id=v_uid and active=true and status='approved';
  if not found then return false; end if;
  if v_access.app_role='owner' then return true; end if;

  v_permissions := private.gold_effective_permissions(v_uid);
  v_limit := coalesce((v_permissions->>'document_limit')::integer,0);
  if v_limit<=0 then return true; end if;
  -- PostgREST uses READ COMMITTED; a fixed transaction snapshot cannot safely
  -- enforce a count-based quota after waiting for another writer.
  if current_setting('transaction_isolation') not in ('read committed','read uncommitted') then
    return false;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ash-document-quota:' || v_uid::text,0));
  return (select count(*) from public.documents d where d.owner_id=v_uid)<v_limit;
end;
$function$;
