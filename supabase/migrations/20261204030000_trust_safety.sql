-- supabase/migrations/20261204030000_trust_safety.sql
-- Topluluk Kur — trust & safety: verified (orange) badge, group size tiers, per-community waiver
-- and consent texts, more contact link types (phone + social), reports ("Şikayet et"),
-- admin-created listings for existing official communities.

-- ---------------------------------------------------------------------------
-- More contact types. New enum values are only compared as text in this migration
-- (a value added inside a transaction cannot be used as an enum literal until commit).
-- ---------------------------------------------------------------------------
alter type public.link_type add value if not exists 'phone';
alter type public.link_type add value if not exists 'instagram';
alter type public.link_type add value if not exists 'x';
alter type public.link_type add value if not exists 'linkedin';
alter type public.link_type add value if not exists 'discord';
alter type public.link_type add value if not exists 'tiktok';

create or replace function public.link_url_valid(p_type public.link_type, p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select case p_type::text
    when 'telegram'  then p_url ~* '^https://(t\.me|telegram\.me)/[A-Za-z0-9_+/-]+$'
    when 'whatsapp'  then p_url ~* '^https://(chat\.whatsapp\.com|wa\.me|(www\.)?whatsapp\.com/channel)/[A-Za-z0-9_/-]+$'
    when 'slack'     then p_url ~* '^https://([a-z0-9-]+\.)?slack\.com/[^[:space:]]*$'
    when 'facebook'  then p_url ~* '^https://((www|m|web)\.)?(facebook\.com|fb\.com|fb\.me)/[^[:space:]]+$'
    when 'skool'     then p_url ~* '^https://(www\.)?skool\.com/[^[:space:]]+$'
    when 'youtube'   then p_url ~* '^https://((www|m)\.)?(youtube\.com|youtu\.be)/[^[:space:]]+$'
    when 'email'     then p_url ~* '^mailto:[^@[:space:]/?#]+@[^@[:space:]/?#]+\.[a-z]{2,}$'
    when 'phone'     then p_url ~ '^tel:\+[0-9]{8,15}$'
    when 'instagram' then p_url ~* '^https://(www\.)?instagram\.com/[A-Za-z0-9_.]+/?$'
    when 'x'         then p_url ~* '^https://(www\.)?(x\.com|twitter\.com)/[A-Za-z0-9_]{1,15}/?$'
    when 'linkedin'  then p_url ~* '^https://([a-z]{2,3}\.)?linkedin\.com/(company|in|groups|school)/[^[:space:]]+$'
    when 'discord'   then p_url ~* '^https://(discord\.gg|(www\.)?discord\.com/invite)/[A-Za-z0-9-]+$'
    when 'tiktok'    then p_url ~* '^https://(www\.)?tiktok\.com/@[A-Za-z0-9_.]+/?$'
    else p_url ~* '^https://[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}(:[0-9]{2,5})?(/[^[:space:]]*)?$'
  end;
$$;

-- ---------------------------------------------------------------------------
-- Community trust fields
-- ---------------------------------------------------------------------------
alter table public.communities
  add column verified boolean not null default false,
  add column verified_at timestamptz,
  add column is_official boolean not null default false,
  add column size_tier int check (size_tier in (2, 4, 8, 16, 32, 64, 128, 256, 512, 1024)),
  add column waiver_text text check (char_length(waiver_text) <= 10000),
  add column consent_text text check (char_length(consent_text) <= 10000);

-- Only platform admins can set the orange badge / official flag; owners edit everything else.
create or replace function public.communities_trust_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    new.verified := old.verified;
    new.verified_at := old.verified_at;
    new.is_official := old.is_official;
    new.owner_id := old.owner_id;
  elsif new.verified and not old.verified then
    new.verified_at := now();
  elsif not new.verified then
    new.verified_at := null;
  end if;
  return new;
end;
$$;

create trigger communities_trust_guard
  before update on public.communities
  for each row execute function public.communities_trust_guard();

alter table public.contacts add column waiver_accepted_at timestamptz;

-- Platform admin lists an existing official/real community (not limited by the free plan).
create or replace function public.admin_create_listing(p_name text, p_slug text, p_description text default null)
returns public.communities
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.communities;
begin
  perform public.assert_platform_admin();
  insert into public.communities (owner_id, name, slug, description, is_official, verified, verified_at)
  values (auth.uid(), trim(p_name), lower(trim(p_slug)), nullif(trim(coalesce(p_description, '')), ''), true, true, now())
  returning * into v_row;
  insert into public.community_members (community_id, user_id, role) values (v_row.id, auth.uid(), 'owner');
  return v_row;
end;
$$;

create or replace function public.admin_set_community_verified(p_community uuid, p_verified boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_admin();
  update communities set verified = p_verified where id = p_community;
  if not found then
    raise exception 'community_not_found' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.admin_create_listing(text, text, text) from public, anon;
revoke execute on function public.admin_set_community_verified(uuid, boolean) from public, anon;
grant execute on function public.admin_create_listing(text, text, text) to authenticated;
grant execute on function public.admin_set_community_verified(uuid, boolean) to authenticated;

-- admin_communities: add the trust columns (return type changes → drop + recreate).
drop function if exists public.admin_communities(int);
create or replace function public.admin_communities(p_limit int default 200)
returns table (
  id uuid, slug text, name text, is_public boolean, verified boolean, is_official boolean,
  size_tier int, created_at timestamptz, owner_email text,
  members bigint, contacts bigint, events bigint, links_approved bigint, links_pending bigint,
  posts bigint, open_reports bigint, xp bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_admin();
  return query
  select
    c.id, c.slug, c.name, c.is_public, c.verified, c.is_official, c.size_tier, c.created_at, u.email::text,
    (select count(*) from community_members m where m.community_id = c.id),
    (select count(*) from contacts k where k.community_id = c.id),
    (select count(*) from events e where e.community_id = c.id),
    (select count(*) from community_links l where l.community_id = c.id and l.status = 'approved'),
    (select count(*) from community_links l where l.community_id = c.id and l.status = 'pending'),
    (select count(*) from community_posts p where p.community_id = c.id),
    (select count(*) from reports r where r.community_id = c.id and r.status in ('open', 'reviewing')),
    (select coalesce(sum(x.points), 0)::bigint from xp_events x where x.community_id = c.id)
  from communities c
  left join auth.users u on u.id = c.owner_id
  order by c.created_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 1000);
end;
$$;
revoke execute on function public.admin_communities(int) from public, anon;
grant execute on function public.admin_communities(int) to authenticated;

-- ---------------------------------------------------------------------------
-- Reports ("Şikayet et"). Anyone can report; only platform admins can read them.
-- ---------------------------------------------------------------------------
create table public.reports (
  id            uuid primary key default gen_random_uuid(),
  community_id  uuid references public.communities (id) on delete set null,
  post_id       uuid references public.community_posts (id) on delete set null,
  link_id       uuid references public.community_links (id) on delete set null,
  category      text not null check (category in (
    'para_bagis', 'taciz', 'irkcilik_nefret', 'zorbalik', 'dolandiricilik', 'cocuk_guvenligi', 'sahte_hesap', 'spam', 'diger'
  )),
  description   text not null check (char_length(description) between 10 and 4000),
  contact_email text check (contact_email is null or contact_email ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  reporter_id   uuid references auth.users (id) on delete set null,
  status        text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'rejected')),
  admin_note    text check (char_length(admin_note) <= 2000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index reports_status_idx on public.reports (status, created_at desc);

alter table public.reports enable row level security;

create policy reports_admin_read on public.reports
  for select to authenticated using (public.is_platform_admin());
create policy reports_admin_update on public.reports
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create or replace function public.submit_report(
  p_category text,
  p_description text,
  p_community_slug text default null,
  p_contact_email text default null
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cid uuid;
begin
  if p_community_slug is not null and p_community_slug <> '' then
    select c.id into v_cid from public.communities c where c.slug = lower(trim(p_community_slug));
  end if;

  -- Light abuse guard: at most 20 reports per hour platform-wide from anonymous users for one community.
  if auth.uid() is null and v_cid is not null and (
    select count(*) from public.reports r
    where r.community_id = v_cid and r.reporter_id is null and r.created_at > now() - interval '1 hour'
  ) >= 20 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.reports (community_id, category, description, contact_email, reporter_id)
  values (v_cid, p_category, trim(p_description), nullif(lower(trim(coalesce(p_contact_email, ''))), ''), auth.uid());
  return true;
end;
$$;

revoke execute on function public.submit_report(text, text, text, text) from public;
grant execute on function public.submit_report(text, text, text, text) to anon, authenticated;

-- Join flows record acceptance of the community's own waiver when it has one.
drop function if exists public.submit_join_request(text, text, text, text, boolean, text);
create or replace function public.submit_join_request(
  p_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_consent boolean,
  p_source text default null,
  p_waiver boolean default false
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cid    uuid;
  v_waiver text;
  v_tags   text[] := array['katilim-formu'];
begin
  if p_consent is not true then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;
  if char_length(coalesce(trim(p_full_name), '')) not between 2 and 120 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;
  if p_email is null or char_length(p_email) > 254
     or trim(p_email) !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_email' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_phone, '')) > 32 then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;

  select c.id, c.waiver_text into v_cid, v_waiver
  from public.communities c where c.slug = lower(trim(p_slug)) and c.is_public;
  if v_cid is null then
    raise exception 'community_not_found' using errcode = 'P0002';
  end if;
  if coalesce(trim(v_waiver), '') <> '' and p_waiver is not true then
    raise exception 'waiver_required' using errcode = 'P0001';
  end if;

  if p_source in ('qr', 'link-dizini', 'harita') then
    v_tags := v_tags || p_source;
  end if;

  insert into public.contacts (community_id, full_name, email, phone, stage, tags, source, consent_at, waiver_accepted_at)
  values (
    v_cid, trim(p_full_name), lower(trim(p_email)), nullif(trim(coalesce(p_phone, '')), ''),
    'lead', v_tags, 'join_form', now(),
    case when coalesce(trim(v_waiver), '') <> '' then now() end
  )
  on conflict (community_id, lower(email)) where email is not null do nothing;
  return true;
end;
$$;

revoke execute on function public.submit_join_request(text, text, text, text, boolean, text, boolean) from public;
grant execute on function public.submit_join_request(text, text, text, text, boolean, text, boolean) to anon, authenticated;

-- Account join also requires accepting the waiver when the community has one.
create or replace function public.join_community(p_slug text, p_waiver boolean default false)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_cid    uuid;
  v_waiver text;
  v_email  text;
  v_role   public.member_role;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select c.id, c.waiver_text into v_cid, v_waiver
  from public.communities c where c.slug = lower(trim(p_slug)) and c.is_public;
  if v_cid is null then
    raise exception 'community_not_found' using errcode = 'P0002';
  end if;

  select m.role into v_role from public.community_members m where m.community_id = v_cid and m.user_id = v_uid;
  if v_role is not null then
    return v_role::text;
  end if;

  if coalesce(trim(v_waiver), '') <> '' and p_waiver is not true then
    raise exception 'waiver_required' using errcode = 'P0001';
  end if;

  insert into public.community_members (community_id, user_id, role) values (v_cid, v_uid, 'member');

  select u.email into v_email from auth.users u where u.id = v_uid;
  insert into public.contacts (community_id, user_id, full_name, email, stage, source, consent_at, waiver_accepted_at)
  values (
    v_cid, v_uid, coalesce(nullif(split_part(coalesce(v_email, ''), '@', 1), ''), 'Üye'),
    lower(v_email), 'member', 'account', now(),
    case when coalesce(trim(v_waiver), '') <> '' then now() end
  )
  on conflict (community_id, lower(email)) where email is not null
  do update set user_id = excluded.user_id,
                waiver_accepted_at = coalesce(public.contacts.waiver_accepted_at, excluded.waiver_accepted_at),
                stage = case when public.stage_rank(public.contacts.stage) < public.stage_rank('member')
                             then 'member'::public.lifecycle_stage else public.contacts.stage end;

  return 'member';
end;
$$;

drop function if exists public.join_community(text);
revoke execute on function public.join_community(text, boolean) from public, anon;
grant execute on function public.join_community(text, boolean) to authenticated;
