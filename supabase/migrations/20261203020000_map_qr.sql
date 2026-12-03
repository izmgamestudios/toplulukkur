-- supabase/migrations/20261203020000_map_qr.sql
-- Topluluk Kur — map pins for local links (OpenStreetMap) and QR join-source tagging.

-- ---------------------------------------------------------------------------
-- Map coordinates: only local links can carry a pin; both or neither.
-- ---------------------------------------------------------------------------
alter table public.community_links
  add column lat double precision check (lat between -90 and 90),
  add column lng double precision check (lng between -180 and 180),
  add constraint community_links_coords_pair check ((lat is null) = (lng is null)),
  add constraint community_links_coords_local check (lat is null or scope = 'local');

create index community_links_map_idx on public.community_links (status) where lat is not null;

-- Same guard as before, with coordinates counted as reviewed content:
-- moving an approved pin sends the link back to review.
create or replace function public.community_links_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin boolean := public.is_platform_admin();
begin
  new.updated_at := now();

  if tg_op = 'INSERT' then
    new.submitted_by := auth.uid();
    if not v_admin then
      new.status := 'pending';
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
    return new;
  end if;

  new.community_id := old.community_id;
  new.submitted_by := old.submitted_by;
  new.created_at := old.created_at;

  if not v_admin then
    new.review_note := old.review_note;
    new.reviewed_by := old.reviewed_by;
    new.reviewed_at := old.reviewed_at;
    new.status := old.status;

    if (new.type, new.title, new.url, new.scope, new.country_code, new.city, new.lat, new.lng)
       is distinct from (old.type, old.title, old.url, old.scope, old.country_code, old.city, old.lat, old.lng) then
      new.status := 'pending';
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
  end if;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Join form: optional source tag (e.g. 'qr' when the visitor scanned the QR code).
-- Only allowlisted tags are stored, so the parameter cannot be used to inject tags.
-- ---------------------------------------------------------------------------
drop function if exists public.submit_join_request(text, text, text, text, boolean);

create or replace function public.submit_join_request(
  p_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_consent boolean,
  p_source text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cid  uuid;
  v_tags text[] := array['katilim-formu'];
begin
  if p_consent is not true then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;
  if char_length(coalesce(trim(p_full_name), '')) not between 2 and 120 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  if p_email is null
     or char_length(p_email) > 254
     or trim(p_email) !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_email' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_phone, '')) > 32 then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;

  if p_source in ('qr', 'link-dizini', 'harita') then
    v_tags := v_tags || p_source;
  end if;

  select c.id into v_cid
  from public.communities c
  where c.slug = lower(trim(p_slug)) and c.is_public;

  if v_cid is null then
    raise exception 'community_not_found' using errcode = 'P0002';
  end if;

  insert into public.contacts (community_id, full_name, email, phone, stage, tags, source, consent_at)
  values (
    v_cid,
    trim(p_full_name),
    lower(trim(p_email)),
    nullif(trim(coalesce(p_phone, '')), ''),
    'lead',
    v_tags,
    'join_form',
    now()
  )
  on conflict (community_id, lower(email)) where email is not null do nothing;

  return true;
end;
$$;

revoke execute on function public.submit_join_request(text, text, text, text, boolean, text) from public;
grant execute on function public.submit_join_request(text, text, text, text, boolean, text) to anon, authenticated;
