create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'value_band') then
    create type value_band as enum (
      'everyday',
      'nice_casual',
      'nice_dinner_gift',
      'special',
      'very_special',
      'unknown'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'drink_window_status') then
    create type drink_window_status as enum (
      'drink_now',
      'drink_soon',
      'hold',
      'past_peak',
      'unknown'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'draft_status') then
    create type draft_status as enum (
      'uploaded',
      'ready_to_analyze',
      'analyzing',
      'needs_review',
      'ready_to_save',
      'saved',
      'failed',
      'abandoned',
      'discarded'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'draft_photo_role') then
    create type draft_photo_role as enum (
      'front_label',
      'back_label',
      'import_sticker',
      'other'
    );
  end if;
end $$;

alter type public.photo_role add value if not exists 'import_sticker';

alter table public.bottle_profiles
  add column if not exists value_band value_band null,
  add column if not exists drink_window_status drink_window_status null,
  add column if not exists drink_window_note text null,
  add column if not exists serving_notes text null,
  add column if not exists food_pairings text[] null,
  add column if not exists good_for_tags text[] null,
  add column if not exists plain_english_take text null;

create table if not exists public.drafts (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete restrict,
  status draft_status not null default 'uploaded',
  analysis_model text null,
  analysis_json jsonb null,
  analysis_raw_text text null,
  analysis_error text null,
  analysis_requested_at timestamptz null,
  analysis_completed_at timestamptz null,
  user_context_note text null,
  saved_bottle_profile_id uuid null references public.bottle_profiles (id) on delete set null,
  saved_first_lot_id uuid null references public.inventory_lots (id) on delete set null,
  saved_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint drafts_user_context_note_not_blank check (user_context_note is null or btrim(user_context_note) <> ''),
  constraint drafts_analysis_model_not_blank check (analysis_model is null or btrim(analysis_model) <> ''),
  constraint drafts_analysis_error_not_blank check (analysis_error is null or btrim(analysis_error) <> ''),
  constraint drafts_saved_state_consistent check (
    (
      status <> 'saved'
      and saved_bottle_profile_id is null
      and saved_first_lot_id is null
      and saved_at is null
    )
    or (
      status = 'saved'
      and saved_bottle_profile_id is not null
      and saved_first_lot_id is not null
      and saved_at is not null
    )
  )
);

create table if not exists public.draft_photos (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete restrict,
  draft_id uuid not null references public.drafts (id) on delete cascade,
  photo_role draft_photo_role not null,
  storage_path text not null unique,
  mime_type text not null,
  byte_size integer null,
  width integer null,
  height integer null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint draft_photos_storage_path_not_blank check (btrim(storage_path) <> ''),
  constraint draft_photos_mime_type_not_blank check (btrim(mime_type) <> ''),
  constraint draft_photos_byte_size_non_negative check (byte_size is null or byte_size >= 0),
  constraint draft_photos_dimensions_non_negative check (
    (width is null or width >= 0)
    and (height is null or height >= 0)
  ),
  constraint draft_photos_sort_order_non_negative check (sort_order >= 0)
);

create index if not exists bottle_profiles_household_interpretive_idx
  on public.bottle_profiles (household_id, deleted_at, value_band, drink_window_status);

create index if not exists drafts_household_status_idx
  on public.drafts (household_id, status, deleted_at);

create index if not exists drafts_household_created_idx
  on public.drafts (household_id, created_at desc)
  where deleted_at is null;

create unique index if not exists drafts_saved_bottle_profile_unique_idx
  on public.drafts (saved_bottle_profile_id)
  where saved_bottle_profile_id is not null;

create unique index if not exists drafts_saved_first_lot_unique_idx
  on public.drafts (saved_first_lot_id)
  where saved_first_lot_id is not null;

create index if not exists draft_photos_household_draft_deleted_idx
  on public.draft_photos (household_id, draft_id, deleted_at, sort_order);

create index if not exists draft_photos_household_storage_path_idx
  on public.draft_photos (storage_path)
  where deleted_at is null;

drop trigger if exists set_updated_at_drafts on public.drafts;
create trigger set_updated_at_drafts
before update on public.drafts
for each row
execute function public.set_updated_at();

drop trigger if exists set_updated_at_draft_photos on public.draft_photos;
create trigger set_updated_at_draft_photos
before update on public.draft_photos
for each row
execute function public.set_updated_at();

alter table public.drafts disable row level security;
alter table public.draft_photos disable row level security;

