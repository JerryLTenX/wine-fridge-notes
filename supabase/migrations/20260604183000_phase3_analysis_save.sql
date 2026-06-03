do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'drafts_saved_state_consistency'
  ) then
    alter table public.drafts
      add constraint drafts_saved_state_consistency check (
        (
          status = 'saved'
          and saved_bottle_profile_id is not null
          and saved_first_lot_id is not null
          and saved_at is not null
        )
        or (
          status <> 'saved'
          and saved_bottle_profile_id is null
          and saved_first_lot_id is null
          and saved_at is null
        )
      );
  end if;
end $$;

create index if not exists drafts_household_status_idx
  on public.drafts (household_id, status, deleted_at, updated_at desc);

create index if not exists draft_photos_household_draft_order_idx
  on public.draft_photos (household_id, draft_id, deleted_at, sort_order, created_at);

create unique index if not exists drafts_saved_bottle_profile_id_idx
  on public.drafts (saved_bottle_profile_id)
  where saved_bottle_profile_id is not null;

create or replace function public.save_draft_to_inventory(
  p_household_id uuid,
  p_draft_id uuid,
  p_profile jsonb,
  p_lot jsonb
)
returns table (
  bottle_profile_id uuid,
  first_lot_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  draft_row public.drafts%rowtype;
  v_food_pairings text[];
  v_good_for_tags text[];
begin
  select *
  into draft_row
  from public.drafts
  where household_id = p_household_id
    and id = p_draft_id
    and deleted_at is null
  for update;

  if not found then
    raise exception 'Draft not found.';
  end if;

  if draft_row.saved_bottle_profile_id is not null and draft_row.saved_first_lot_id is not null then
    bottle_profile_id := draft_row.saved_bottle_profile_id;
    first_lot_id := draft_row.saved_first_lot_id;
    return next;
    return;
  end if;

  if draft_row.status in ('abandoned', 'discarded') then
    raise exception 'This draft can no longer be saved.';
  end if;

  if jsonb_typeof(coalesce(p_profile->'food_pairings', '[]'::jsonb)) = 'array' then
    select array(
      select jsonb_array_elements_text(coalesce(p_profile->'food_pairings', '[]'::jsonb))
    )
    into v_food_pairings;
  end if;

  if jsonb_typeof(coalesce(p_profile->'good_for_tags', '[]'::jsonb)) = 'array' then
    select array(
      select jsonb_array_elements_text(coalesce(p_profile->'good_for_tags', '[]'::jsonb))
    )
    into v_good_for_tags;
  end if;

  insert into public.bottle_profiles (
    household_id,
    producer,
    bottle_name,
    vintage,
    beverage_category,
    value_band,
    drink_window_status,
    drink_window_note,
    serving_notes,
    food_pairings,
    good_for_tags,
    plain_english_take,
    region_country,
    grape_varietal_style,
    favorite,
    notes
  ) values (
    p_household_id,
    nullif(trim(coalesce(p_profile->>'producer', '')), ''),
    nullif(trim(coalesce(p_profile->>'bottle_name', '')), ''),
    nullif(p_profile->>'vintage', '')::smallint,
    nullif(p_profile->>'beverage_category', '')::beverage_category,
    nullif(p_profile->>'value_band', '')::value_band,
    nullif(p_profile->>'drink_window_status', '')::drink_window_status,
    nullif(trim(coalesce(p_profile->>'drink_window_note', '')), ''),
    nullif(trim(coalesce(p_profile->>'serving_notes', '')), ''),
    v_food_pairings,
    v_good_for_tags,
    nullif(trim(coalesce(p_profile->>'plain_english_take', '')), ''),
    nullif(trim(coalesce(p_profile->>'region_country', '')), ''),
    nullif(trim(coalesce(p_profile->>'grape_varietal_style', '')), ''),
    coalesce((p_profile->>'favorite')::boolean, false),
    nullif(trim(coalesce(p_profile->>'notes', '')), '')
  )
  returning id into bottle_profile_id;

  insert into public.inventory_lots (
    household_id,
    bottle_profile_id,
    quantity,
    zone,
    shelf,
    position,
    location_note,
    source_type,
    source_person_or_place,
    occasion,
    acquired_at,
    provenance_note,
    social_note,
    gift_safety
  ) values (
    p_household_id,
    bottle_profile_id,
    greatest(1, coalesce((p_lot->>'quantity')::integer, 1)),
    nullif(p_lot->>'zone', '')::zone,
    nullif(trim(coalesce(p_lot->>'shelf', '')), ''),
    nullif(p_lot->>'position', '')::shelf_position,
    nullif(trim(coalesce(p_lot->>'location_note', '')), ''),
    nullif(p_lot->>'source_type', '')::source_type,
    nullif(trim(coalesce(p_lot->>'source_person_or_place', '')), ''),
    nullif(trim(coalesce(p_lot->>'occasion', '')), ''),
    nullif(p_lot->>'acquired_at', '')::date,
    nullif(trim(coalesce(p_lot->>'provenance_note', '')), ''),
    nullif(trim(coalesce(p_lot->>'social_note', '')), ''),
    nullif(p_lot->>'gift_safety', '')::gift_safety
  )
  returning id into first_lot_id;

  insert into public.bottle_photos (
    household_id,
    bottle_profile_id,
    photo_role,
    storage_path,
    mime_type,
    byte_size,
    width,
    height,
    sort_order,
    caption
  )
  select
    household_id,
    bottle_profile_id,
    photo_role,
    storage_path,
    mime_type,
    byte_size,
    width,
    height,
    sort_order,
    caption
  from public.draft_photos
  where household_id = p_household_id
    and draft_id = p_draft_id
    and deleted_at is null
  order by sort_order asc, created_at asc;

  update public.drafts
    set status = 'saved',
        saved_bottle_profile_id = bottle_profile_id,
        saved_first_lot_id = first_lot_id,
        saved_at = now(),
        analysis_error = null,
        updated_at = now()
  where household_id = p_household_id
    and id = p_draft_id;

  return next;
  return;
end;
$$;

grant execute on function public.save_draft_to_inventory(uuid, uuid, jsonb, jsonb) to service_role;
revoke all on function public.save_draft_to_inventory(uuid, uuid, jsonb, jsonb) from public;
