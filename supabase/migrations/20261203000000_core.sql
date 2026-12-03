-- supabase/migrations/20261203000000_core.sql
-- Topluluk Kur — core schema: communities, members, contacts (lifecycle), XP.
-- Multi-tenant model: every row carries community_id; isolation is enforced by RLS.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('owner', 'admin', 'moderator', 'member');

-- Order matters: stage_rank() uses enum order to detect forward moves.
create type public.lifecycle_stage as enum (
  'lead', 'follower', 'member', 'active_member', 'customer', 'client', 'team'
);

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.communities (
  id          uuid primary key default gen_random_uuid(),
  parent_id   uuid references public.communities (id) on delete set null,
  owner_id    uuid not null references auth.users (id) on delete cascade,
  slug        text not null unique
              check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name        text not null check (char_length(name) between 3 and 80),
  description text check (char_length(description) <= 500),
  is_public   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index communities_owner_idx on public.communities (owner_id);
create index communities_parent_idx on public.communities (parent_id);

create table public.community_members (
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         public.member_role not null default 'member',
  joined_at    timestamptz not null default now(),
  primary key (community_id, user_id)
);
create index community_members_user_idx on public.community_members (user_id);

create table public.contacts (
  id           uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id      uuid references auth.users (id) on delete set null,
  full_name    text not null check (char_length(full_name) between 2 and 120),
  email        text check (char_length(email) <= 254),
  phone        text check (char_length(phone) <= 32),
  stage        public.lifecycle_stage not null default 'lead',
  tags         text[] not null default '{}',
  source       text not null default 'manual' check (source in ('manual', 'join_form', 'import')),
  consent_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index contacts_community_stage_idx on public.contacts (community_id, stage);
create unique index contacts_community_email_uq
  on public.contacts (community_id, lower(email)) where email is not null;

create table public.xp_events (
  id           bigint generated always as identity primary key,
  community_id uuid not null references public.communities (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  action       text not null,
  points       int not null check (points between 0 and 500),
  created_at   timestamptz not null default now()
);
create index xp_events_community_idx on public.xp_events (community_id, created_at desc);
create index xp_events_cap_idx on public.xp_events (community_id, user_id, action, created_at desc);

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

-- Role check used by every policy. SECURITY DEFINER avoids recursive RLS on community_members.
create or replace function public.has_community_role(cid uuid, roles public.member_role[])
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.community_members m
    where m.community_id = cid
      and m.user_id = auth.uid()
      and m.role = any (roles)
  );
$$;

create or replace function public.stage_rank(s public.lifecycle_stage)
returns int
language sql
immutable
set search_path = public
as $$
  select array_position(enum_range(null::public.lifecycle_stage), s);
$$;

-- XP is written ONLY here (server side), with a rolling 24h cap per action (anti-cheat).
create or replace function public.award_xp(
  p_community uuid,
  p_user uuid,
  p_action text,
  p_points int,
  p_daily_cap int default 20
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user is null then
    return;
  end if;

  if (
    select count(*)
    from public.xp_events e
    where e.community_id = p_community
      and e.user_id = p_user
      and e.action = p_action
      and e.created_at > now() - interval '1 day'
  ) >= p_daily_cap then
    return;
  end if;

  insert into public.xp_events (community_id, user_id, action, points)
  values (p_community, p_user, p_action, p_points);
end;
$$;

revoke execute on function public.award_xp(uuid, uuid, text, int, int) from public, anon, authenticated;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger contacts_touch_updated_at
  before update on public.contacts
  for each row execute function public.touch_updated_at();

-- Award XP for real community work: adding contacts and moving them forward in the lifecycle.
create or replace function public.contacts_xp_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
begin
  -- Public join-form inserts run as anon: credit the community owner.
  v_user := coalesce(
    auth.uid(),
    (select c.owner_id from public.communities c where c.id = new.community_id)
  );

  if tg_op = 'INSERT' then
    perform public.award_xp(new.community_id, v_user, 'contact_added', 5);
  elsif tg_op = 'UPDATE'
    and new.stage is distinct from old.stage
    and public.stage_rank(new.stage) > public.stage_rank(old.stage) then
    perform public.award_xp(new.community_id, v_user, 'stage_advanced', 10);
  end if;

  return new;
end;
$$;

create trigger contacts_xp
  after insert or update of stage on public.contacts
  for each row execute function public.contacts_xp_trigger();

-- ---------------------------------------------------------------------------
-- RPCs
-- ---------------------------------------------------------------------------

-- Atomic community creation: insert + owner membership + XP. Plan limit enforced server side.
create or replace function public.create_community(
  p_name text,
  p_slug text,
  p_description text default null
)
returns public.communities
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid    uuid := auth.uid();
  v_parent uuid;
  v_row    public.communities;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- Free tier: 1 community per owner. Replace with a plans table in Sprint 5.
  if (select count(*) from public.communities c where c.owner_id = v_uid) >= 1 then
    raise exception 'community_limit_reached' using errcode = 'P0001';
  end if;

  -- Every founder community hangs under the root community (slug: topluluk-kur), if it exists.
  select c.id into v_parent from public.communities c where c.slug = 'topluluk-kur';

  insert into public.communities (owner_id, parent_id, name, slug, description)
  values (
    v_uid,
    v_parent,
    trim(p_name),
    lower(trim(p_slug)),
    nullif(trim(coalesce(p_description, '')), '')
  )
  returning * into v_row;

  insert into public.community_members (community_id, user_id, role)
  values (v_row.id, v_uid, 'owner');

  perform public.award_xp(v_row.id, v_uid, 'community_created', 50, 1);

  return v_row;
end;
$$;

revoke execute on function public.create_community(text, text, text) from public, anon;
grant execute on function public.create_community(text, text, text) to authenticated;

-- Public join form. Always returns true for valid input (does not leak whether an email exists).
create or replace function public.submit_join_request(
  p_slug text,
  p_full_name text,
  p_email text,
  p_phone text,
  p_consent boolean
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cid uuid;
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
    array['katilim-formu'],
    'join_form',
    now()
  )
  on conflict (community_id, lower(email)) where email is not null do nothing;

  return true;
end;
$$;

revoke execute on function public.submit_join_request(text, text, text, text, boolean) from public;
grant execute on function public.submit_join_request(text, text, text, text, boolean) to anon, authenticated;

-- Total XP of a community (RLS of the caller applies).
create or replace function public.community_xp(p_community uuid)
returns int
language sql
stable
security invoker
set search_path = public
as $$
  select coalesce(sum(e.points), 0)::int
  from public.xp_events e
  where e.community_id = p_community;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.communities enable row level security;
alter table public.community_members enable row level security;
alter table public.contacts enable row level security;
alter table public.xp_events enable row level security;

-- communities: public ones are readable by anyone (landing page /c/[slug]); private ones by members.
-- No INSERT policy: creation goes through create_community().
create policy communities_read on public.communities
  for select to anon, authenticated
  using (
    is_public
    or public.has_community_role(id, array['owner', 'admin', 'moderator', 'member']::public.member_role[])
  );

create policy communities_admin_update on public.communities
  for update to authenticated
  using (public.has_community_role(id, array['owner', 'admin']::public.member_role[]))
  with check (public.has_community_role(id, array['owner', 'admin']::public.member_role[]));

create policy communities_owner_delete on public.communities
  for delete to authenticated
  using (owner_id = auth.uid());

-- community_members
create policy members_read on public.community_members
  for select to authenticated
  using (public.has_community_role(community_id, array['owner', 'admin', 'moderator', 'member']::public.member_role[]));

create policy members_admin_insert on public.community_members
  for insert to authenticated
  with check (
    public.has_community_role(community_id, array['owner', 'admin']::public.member_role[])
    and role <> 'owner'
  );

create policy members_admin_update on public.community_members
  for update to authenticated
  using (
    public.has_community_role(community_id, array['owner', 'admin']::public.member_role[])
    and role <> 'owner'
  )
  with check (role <> 'owner');

create policy members_admin_delete on public.community_members
  for delete to authenticated
  using (
    public.has_community_role(community_id, array['owner', 'admin']::public.member_role[])
    and role <> 'owner'
  );

-- contacts: staff only (personal data, KVKK). Public sign-ups go through submit_join_request().
create policy contacts_staff_all on public.contacts
  for all to authenticated
  using (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]))
  with check (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]));

-- xp_events: read-only for members; inserts only via award_xp() (SECURITY DEFINER).
create policy xp_read on public.xp_events
  for select to authenticated
  using (public.has_community_role(community_id, array['owner', 'admin', 'moderator', 'member']::public.member_role[]));
