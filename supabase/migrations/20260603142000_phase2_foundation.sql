create extension if not exists pgcrypto;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'beverage_category') then
    create type beverage_category as enum (
      'still_wine',
      'sparkling_wine',
      'champagne',
      'sake',
      'beer',
      'spirits',
      'other'
    );
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'zone') then
    create type zone as enum ('upper', 'lower');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'shelf_position') then
    create type shelf_position as enum ('left', 'center', 'right');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'source_type') then
    create type source_type as enum ('bought', 'gift', 'restaurant', 'trip', 'unknown');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'gift_safety') then
    create type gift_safety as enum ('safe', 'check_provenance', 'do_not_gift', 'unknown');
  end if;
end $$;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'photo_role') then
    create type photo_role as enum ('front_label', 'back_label', 'other');
  end if;
end $$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  display_name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint households_slug_not_blank check (btrim(slug) <> ''),
  constraint households_display_name_not_blank check (btrim(display_name) <> '')
);

create table if not exists public.bottle_profiles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete restrict,
  producer text not null,
  bottle_name text not null,
  vintage smallint null,
  beverage_category beverage_category not null,
  region_country text null,
  grape_varietal_style text null,
  favorite boolean not null default false,
  notes text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint bottle_profiles_producer_not_blank check (btrim(producer) <> ''),
  constraint bottle_profiles_name_not_blank check (btrim(bottle_name) <> ''),
  constraint bottle_profiles_vintage_reasonable check (vintage is null or (vintage between 1800 and 2200))
);

create table if not exists public.inventory_lots (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete restrict,
  bottle_profile_id uuid not null references public.bottle_profiles (id) on delete restrict,
  quantity integer not null,
  zone zone not null,
  shelf text not null,
  position shelf_position null,
  location_note text null,
  source_type source_type not null default 'unknown',
  source_person_or_place text null,
  occasion text null,
  acquired_at date null,
  provenance_note text null,
  social_note text null,
  gift_safety gift_safety not null default 'unknown',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint inventory_lots_quantity_non_negative check (quantity >= 0),
  constraint inventory_lots_shelf_not_blank check (btrim(shelf) <> ''),
  constraint inventory_lots_source_person_or_place_not_blank check (source_person_or_place is null or btrim(source_person_or_place) <> ''),
  constraint inventory_lots_occasion_not_blank check (occasion is null or btrim(occasion) <> '')
);

create table if not exists public.bottle_photos (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete restrict,
  bottle_profile_id uuid not null references public.bottle_profiles (id) on delete restrict,
  photo_role photo_role not null,
  storage_path text not null unique,
  mime_type text not null,
  byte_size integer null,
  width integer null,
  height integer null,
  sort_order integer not null default 0,
  caption text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null,
  constraint bottle_photos_storage_path_not_blank check (btrim(storage_path) <> ''),
  constraint bottle_photos_mime_type_not_blank check (btrim(mime_type) <> ''),
  constraint bottle_photos_byte_size_non_negative check (byte_size is null or byte_size >= 0),
  constraint bottle_photos_dimensions_non_negative check (
    (width is null or width >= 0)
    and (height is null or height >= 0)
  ),
  constraint bottle_photos_sort_order_non_negative check (sort_order >= 0)
);

create index if not exists households_deleted_at_idx
  on public.households (deleted_at);

create index if not exists bottle_profiles_household_deleted_idx
  on public.bottle_profiles (household_id, deleted_at);

create index if not exists bottle_profiles_household_identity_idx
  on public.bottle_profiles (household_id, producer, bottle_name)
  where deleted_at is null;

create index if not exists inventory_lots_household_profile_deleted_idx
  on public.inventory_lots (household_id, bottle_profile_id, deleted_at);

create index if not exists inventory_lots_household_location_idx
  on public.inventory_lots (household_id, zone, shelf, position)
  where deleted_at is null;

create index if not exists bottle_photos_household_profile_deleted_idx
  on public.bottle_photos (household_id, bottle_profile_id, deleted_at, sort_order);

create index if not exists bottle_photos_household_storage_path_idx
  on public.bottle_photos (storage_path)
  where deleted_at is null;

drop trigger if exists set_updated_at_households on public.households;
create trigger set_updated_at_households
before update on public.households
for each row
execute function public.set_updated_at();

drop trigger if exists set_updated_at_bottle_profiles on public.bottle_profiles;
create trigger set_updated_at_bottle_profiles
before update on public.bottle_profiles
for each row
execute function public.set_updated_at();

drop trigger if exists set_updated_at_inventory_lots on public.inventory_lots;
create trigger set_updated_at_inventory_lots
before update on public.inventory_lots
for each row
execute function public.set_updated_at();

drop trigger if exists set_updated_at_bottle_photos on public.bottle_photos;
create trigger set_updated_at_bottle_photos
before update on public.bottle_photos
for each row
execute function public.set_updated_at();

insert into public.households (slug, display_name)
values ('default', 'Wine Fridge Notes')
on conflict (slug) do update
set display_name = excluded.display_name,
    deleted_at = null,
    updated_at = now();

alter table public.households disable row level security;
alter table public.bottle_profiles disable row level security;
alter table public.inventory_lots disable row level security;
alter table public.bottle_photos disable row level security;

