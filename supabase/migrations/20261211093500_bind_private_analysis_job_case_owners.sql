-- Preserve existing job-deletion semantics; enforce the complete job/case/owner tuple.
create unique index if not exists case_analysis_jobs_id_case_owner_uidx on public.case_analysis_jobs(id,case_id,owner_id);
alter table private.case_response_cache add constraint case_response_cache_job_case_owner_fkey foreign key (origin_job_id,case_id,owner_id) references public.case_analysis_jobs(id,case_id,owner_id) on delete cascade;
alter table private.retained_case_work add constraint retained_case_work_job_case_owner_fkey foreign key (origin_job_id,case_id,owner_id) references public.case_analysis_jobs(id,case_id,owner_id) on delete cascade;
alter table private.case_analysis_repair_credits add constraint repair_credits_failed_job_case_owner_fkey foreign key (failed_job_id,case_id,owner_id) references public.case_analysis_jobs(id,case_id,owner_id) on delete cascade;
-- Existing single-column FK sets used_by_job_id to NULL on deletion. Check after that action.
alter table private.case_analysis_repair_credits add constraint repair_credits_used_job_case_owner_fkey foreign key (used_by_job_id,case_id,owner_id) references public.case_analysis_jobs(id,case_id,owner_id) deferrable initially deferred;
