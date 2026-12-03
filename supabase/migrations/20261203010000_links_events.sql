-- supabase/migrations/20261203010000_links_events.sql
-- Topluluk Kur — external links (admin-approved, location-scoped, tracked redirects)
-- and Sprint 3 core: events, attendance, weekly streak.

-- ---------------------------------------------------------------------------
-- Platform admins (Topluluk Kur team). Bootstrap via SQL editor:
--   insert into public.platform_admins (user_id) values ('<auth.users.id>');
-- ---------------------------------------------------------------------------
create table public.platform_admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.platform_admins enable row level security;

create policy platform_admins_read_self on public.platform_admins
  for select to authenticated
  using (user_id = auth.uid());

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.platform_admins a where a.user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- External links
-- ---------------------------------------------------------------------------
create type public.link_type as enum (
  'telegram', 'whatsapp', 'slack', 'facebook', 'skool', 'youtube', 'website', 'email', 'form'
);
create type public.link_scope as enum ('local', 'national', 'international');
create type public.link_status as enum ('pending', 'approved', 'rejected');

-- Host allowlist per platform. The host must be followed by "/" so look-alike hosts
-- (t.me.evil.com, t.me@evil.com) never match. Generic types reject userinfo and non-https.
create or replace function public.link_url_valid(p_type public.link_type, p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select case p_type
    when 'telegram' then p_url ~* '^https://(t\.me|telegram\.me)/[A-Za-z0-9_+/-]+$'
    when 'whatsapp' then p_url ~* '^https://(chat\.whatsapp\.com|wa\.me|(www\.)?whatsapp\.com/channel)/[A-Za-z0-9_/-]+$'
    when 'slack'    then p_url ~* '^https://([a-z0-9-]+\.)?slack\.com/[^[:space:]]*$'
    when 'facebook' then p_url ~* '^https://((www|m|web)\.)?(facebook\.com|fb\.com|fb\.me)/[^[:space:]]+$'
    when 'skool'    then p_url ~* '^https://(www\.)?skool\.com/[^[:space:]]+$'
    when 'youtube'  then p_url ~* '^https://((www|m)\.)?(youtube\.com|youtu\.be)/[^[:space:]]+$'
    when 'email'    then p_url ~* '^mailto:[^@[:space:]/?#]+@[^@[:space:]/?#]+\.[a-z]{2,}$'
    else p_url ~* '^https://[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}(:[0-9]{2,5})?(/[^[:space:]]*)?$'
  end;
$$;

create table public.community_links (
  id           uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  type         public.link_type not null,
  title        text not null check (char_length(title) between 2 and 80),
  url          text not null check (char_length(url) <= 2048),
  scope        public.link_scope not null default 'national',
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  city         text check (char_length(city) between 2 and 80),
  status       public.link_status not null default 'pending',
  review_note  text check (char_length(review_note) <= 300),
  reviewed_by  uuid references auth.users (id) on delete set null,
  reviewed_at  timestamptz,
  submitted_by uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint community_links_url_matches_type check (public.link_url_valid(type, url)),
  constraint community_links_scope_location check (
    (scope = 'international')
    or (scope = 'national' and country_code is not null)
    or (scope = 'local' and country_code is not null and city is not null)
  )
);
create index community_links_community_idx on public.community_links (community_id, status);
create index community_links_directory_idx on public.community_links (status, scope, country_code, city);

-- Guard: only platform admins may set status/review fields. Any content change by
-- community staff sends an approved link back to review (no bait-and-switch after approval).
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

  -- UPDATE
  new.community_id := old.community_id;
  new.submitted_by := old.submitted_by;
  new.created_at := old.created_at;

  if not v_admin then
    new.review_note := old.review_note;
    new.reviewed_by := old.reviewed_by;
    new.reviewed_at := old.reviewed_at;
    new.status := old.status;

    if (new.type, new.title, new.url, new.scope, new.country_code, new.city)
       is distinct from (old.type, old.title, old.url, old.scope, old.country_code, old.city) then
      new.status := 'pending';
      new.review_note := null;
      new.reviewed_by := null;
      new.reviewed_at := null;
    end if;
  end if;

  return new;
end;
$$;

create trigger community_links_guard
  before insert or update on public.community_links
  for each row execute function public.community_links_guard();

-- Click analytics, one row per link per day (no personal data stored).
create table public.link_clicks_daily (
  link_id uuid not null references public.community_links (id) on delete cascade,
  day     date not null,
  clicks  int not null default 0 check (clicks >= 0),
  primary key (link_id, day)
);

alter table public.community_links enable row level security;
alter table public.link_clicks_daily enable row level security;

create policy links_read on public.community_links
  for select to anon, authenticated
  using (
    (
      status = 'approved'
      and exists (select 1 from public.communities c where c.id = community_id and c.is_public)
    )
    or public.has_community_role(community_id, array['owner', 'admin', 'moderator', 'member']::public.member_role[])
    or public.is_platform_admin()
  );

create policy links_staff_insert on public.community_links
  for insert to authenticated
  with check (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]));

create policy links_staff_or_admin_update on public.community_links
  for update to authenticated
  using (
    public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    or public.is_platform_admin()
  );

create policy links_owner_or_admin_delete on public.community_links
  for delete to authenticated
  using (
    public.has_community_role(community_id, array['owner', 'admin']::public.member_role[])
    or public.is_platform_admin()
  );

create policy link_clicks_staff_read on public.link_clicks_daily
  for select to authenticated
  using (
    exists (
      select 1 from public.community_links l
      where l.id = link_id
        and (
          public.has_community_role(l.community_id, array['owner', 'admin', 'moderator']::public.member_role[])
          or public.is_platform_admin()
        )
    )
  );

-- Platform admin review. Awards XP to the community owner on first approval.
create or replace function public.review_link(
  p_link uuid,
  p_status public.link_status,
  p_note text default null
)
returns public.community_links
language plpgsql
security definer
set search_path = public
as $$
declare
  v_old public.community_links;
  v_row public.community_links;
  v_owner uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'not_platform_admin' using errcode = '42501';
  end if;
  if p_status not in ('approved', 'rejected') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;
  if char_length(coalesce(p_note, '')) > 300 then
    raise exception 'note_too_long' using errcode = 'P0001';
  end if;

  select * into v_old from public.community_links where id = p_link for update;
  if not found then
    raise exception 'link_not_found' using errcode = 'P0002';
  end if;

  update public.community_links
  set status = p_status,
      review_note = nullif(trim(coalesce(p_note, '')), ''),
      reviewed_by = auth.uid(),
      reviewed_at = now()
  where id = p_link
  returning * into v_row;

  if p_status = 'approved' and v_old.status <> 'approved' then
    select c.owner_id into v_owner from public.communities c where c.id = v_row.community_id;
    perform public.award_xp(v_row.community_id, v_owner, 'link_approved', 15, 5);
  end if;

  return v_row;
end;
$$;

revoke execute on function public.review_link(uuid, public.link_status, text) from public, anon;
grant execute on function public.review_link(uuid, public.link_status, text) to authenticated;

-- Redirect resolver for /go/[id]: only approved links of public communities; counts the click.
create or replace function public.resolve_link(p_link uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_url text;
begin
  select l.url into v_url
  from public.community_links l
  join public.communities c on c.id = l.community_id
  where l.id = p_link and l.status = 'approved' and c.is_public;

  if v_url is null then
    return null;
  end if;

  insert into public.link_clicks_daily (link_id, day, clicks)
  values (p_link, (now() at time zone 'Europe/Istanbul')::date, 1)
  on conflict (link_id, day) do update set clicks = public.link_clicks_daily.clicks + 1;

  return v_url;
end;
$$;

revoke execute on function public.resolve_link(uuid) from public;
grant execute on function public.resolve_link(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Events + attendance (Sprint 3)
-- ---------------------------------------------------------------------------
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  title        text not null check (char_length(title) between 3 and 120),
  description  text check (char_length(description) <= 1000),
  starts_at    timestamptz not null,
  mode         text not null default 'online' check (mode in ('online', 'offline', 'hybrid')),
  location     text check (char_length(location) <= 200),
  created_by   uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now()
);
create index events_community_starts_idx on public.events (community_id, starts_at desc);

create table public.event_attendance (
  event_id      uuid not null references public.events (id) on delete cascade,
  contact_id    uuid not null references public.contacts (id) on delete cascade,
  checked_in_at timestamptz not null default now(),
  primary key (event_id, contact_id)
);
create index event_attendance_contact_idx on public.event_attendance (contact_id);

-- Attendance must stay inside one community.
create or replace function public.event_attendance_same_community()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select e.community_id from public.events e where e.id = new.event_id)
     is distinct from (select c.community_id from public.contacts c where c.id = new.contact_id) then
    raise exception 'cross_community_attendance' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger event_attendance_same_community
  before insert or update on public.event_attendance
  for each row execute function public.event_attendance_same_community();

create or replace function public.events_xp_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_community uuid;
  v_user uuid;
begin
  if tg_table_name = 'events' then
    v_community := new.community_id;
  else
    select e.community_id into v_community from public.events e where e.id = new.event_id;
  end if;

  v_user := coalesce(
    auth.uid(),
    (select c.owner_id from public.communities c where c.id = v_community)
  );

  if tg_table_name = 'events' then
    perform public.award_xp(v_community, v_user, 'event_created', 20, 3);
  else
    perform public.award_xp(v_community, v_user, 'attendance_recorded', 2, 100);
  end if;

  return new;
end;
$$;

create trigger events_xp
  after insert on public.events
  for each row execute function public.events_xp_trigger();

create trigger event_attendance_xp
  after insert on public.event_attendance
  for each row execute function public.events_xp_trigger();

alter table public.events enable row level security;
alter table public.event_attendance enable row level security;

create policy events_read on public.events
  for select to anon, authenticated
  using (
    exists (select 1 from public.communities c where c.id = community_id and c.is_public)
    or public.has_community_role(community_id, array['owner', 'admin', 'moderator', 'member']::public.member_role[])
  );

create policy events_staff_insert on public.events
  for insert to authenticated
  with check (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]));

create policy events_staff_update on public.events
  for update to authenticated
  using (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]))
  with check (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]));

create policy events_staff_delete on public.events
  for delete to authenticated
  using (public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[]));

-- Attendance links people (personal data) to events: staff only.
create policy attendance_staff_all on public.event_attendance
  for all to authenticated
  using (
    exists (
      select 1 from public.events e
      where e.id = event_id
        and public.has_community_role(e.community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    )
  )
  with check (
    exists (
      select 1 from public.events e
      where e.id = event_id
        and public.has_community_role(e.community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    )
  );

-- Consecutive ISO weeks (Europe/Istanbul) with at least one event that has already started.
-- The current week counts only once it has an event; until then the streak runs to last week.
create or replace function public.community_streak(p_community uuid)
returns int
language plpgsql
stable
security invoker
set search_path = public
as $$
declare
  v_week   date := date_trunc('week', now() at time zone 'Europe/Istanbul')::date;
  v_streak int := 0;
begin
  if not exists (
    select 1 from public.events e
    where e.community_id = p_community
      and e.starts_at <= now()
      and date_trunc('week', e.starts_at at time zone 'Europe/Istanbul')::date = v_week
  ) then
    v_week := v_week - 7;
  end if;

  loop
    exit when not exists (
      select 1 from public.events e
      where e.community_id = p_community
        and e.starts_at <= now()
        and date_trunc('week', e.starts_at at time zone 'Europe/Istanbul')::date = v_week
    );
    v_streak := v_streak + 1;
    v_week := v_week - 7;
    exit when v_streak >= 520;
  end loop;

  return v_streak;
end;
$$;
