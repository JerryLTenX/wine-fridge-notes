do $$
begin
  if not exists (select 1 from pg_type where typname = 'bottle_improvement_run_status') then
    create type bottle_improvement_run_status as enum (
      'created',
      'analyzing',
      'needs_review',
      'applied',
      'failed',
      'discarded'
    );
  end if;
end $$;

create table if not exists public.bottle_improvement_runs (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete restrict,
  bottle_profile_id uuid not null references public.bottle_profiles (id) on delete restrict,
  status bottle_improvement_run_status not null default 'created',
  analysis_model text null,
  input_snapshot_json jsonb null,
  suggested_json jsonb null,
  analysis_raw_text text null,
  analysis_error text null,
  analysis_requested_at timestamptz null,
  analysis_completed_at timestamptz null,
  applied_at timestamptz null,
  discarded_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bottle_improvement_runs_analysis_model_not_blank check (analysis_model is null or btrim(analysis_model) <> ''),
  constraint bottle_improvement_runs_analysis_error_not_blank check (analysis_error is null or btrim(analysis_error) <> ''),
  constraint bottle_improvement_runs_terminal_state check (
    (applied_at is null and discarded_at is null)
    or (applied_at is not null and status = 'applied')
    or (discarded_at is not null and status = 'discarded')
  )
);

create index if not exists bottle_improvement_runs_household_bottle_status_updated_idx
  on public.bottle_improvement_runs (household_id, bottle_profile_id, status, updated_at desc);

create unique index if not exists bottle_improvement_runs_active_unique_idx
  on public.bottle_improvement_runs (household_id, bottle_profile_id)
  where status in ('created', 'analyzing', 'needs_review');

drop trigger if exists set_updated_at_bottle_improvement_runs on public.bottle_improvement_runs;
create trigger set_updated_at_bottle_improvement_runs
before update on public.bottle_improvement_runs
for each row
execute function public.set_updated_at();

alter table public.bottle_improvement_runs disable row level security;

