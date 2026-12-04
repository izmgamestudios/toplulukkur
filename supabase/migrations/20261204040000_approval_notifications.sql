-- 20261204040000_approval_notifications.sql
-- 1) Community approval: new communities stay hidden (is_public = false) until a platform admin approves.
--    Reusing is_public keeps every existing RLS policy and SECURITY DEFINER check valid unchanged.
-- 2) Community location (map shows every listed community, not only local links).
-- 3) In-app notifications, written only by SECURITY DEFINER triggers.

-- ---------------------------------------------------------------------------
-- 1. Approval
-- ---------------------------------------------------------------------------
alter table public.communities
  add column approval_status text not null default 'pending'
    check (approval_status in ('pending', 'approved', 'rejected')),
  add column approved_at timestamptz,
  add column rejection_reason text check (char_length(rejection_reason) <= 500);

-- Existing rows: official listings and admin-owned communities are approved; member-created ones wait.
update public.communities c
set approval_status = case
      when c.is_official or exists (select 1 from public.platform_admins a where a.user_id = c.owner_id) then 'approved'
      else 'pending' end,
    approved_at = case
      when c.is_official or exists (select 1 from public.platform_admins a where a.user_id = c.owner_id) then now() end;
update public.communities set is_public = false where approval_status <> 'approved';

create or replace function public.communities_approval_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_platform_admin() then
    new.approval_status := 'approved';
    new.approved_at := now();
  else
    new.approval_status := 'pending';
    new.approved_at := null;
    new.is_public := false;
  end if;
  return new;
end;
$$;

create trigger communities_approval_insert
  before insert on public.communities
  for each row execute function public.communities_approval_insert();

-- Extend the trust guard: only platform admins change approval; unapproved communities cannot go public.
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
    new.approval_status := old.approval_status;
    new.approved_at := old.approved_at;
    new.rejection_reason := old.rejection_reason;
  else
    if new.verified and not old.verified then
      new.verified_at := now();
    elsif not new.verified then
      new.verified_at := null;
    end if;
    if new.approval_status = 'approved' and old.approval_status <> 'approved' then
      new.approved_at := now();
      new.rejection_reason := null;
    end if;
  end if;
  if new.approval_status <> 'approved' then
    new.is_public := false;
  end if;
  return new;
end;
$$;

-- Platform admins must see pending/hidden communities to review them.
create policy communities_platform_admin_read on public.communities
  for select to authenticated
  using (public.is_platform_admin());

create or replace function public.admin_set_community_approval(p_community uuid, p_status text, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_admin();
  if p_status not in ('pending', 'approved', 'rejected') then
    raise exception 'invalid_status' using errcode = 'P0001';
  end if;
  update public.communities
  set approval_status = p_status,
      is_public = (p_status = 'approved'),
      rejection_reason = case when p_status = 'rejected' then nullif(trim(coalesce(p_reason, '')), '') end
  where id = p_community;
end;
$$;

revoke execute on function public.admin_set_community_approval(uuid, text, text) from public;
grant execute on function public.admin_set_community_approval(uuid, text, text) to authenticated;

-- Teaser for /c/[slug] while a community waits for approval: name and short text only.
create or replace function public.community_teaser(p_slug text)
returns table (name text, description text, cover_url text)
language sql
stable
security definer
set search_path = public
as $$
  select c.name, c.description, c.cover_url
  from public.communities c
  where c.slug = lower(trim(p_slug)) and c.approval_status = 'pending';
$$;

revoke execute on function public.community_teaser(text) from public;
grant execute on function public.community_teaser(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Location on communities
-- ---------------------------------------------------------------------------
alter table public.communities
  add column country_code text check (country_code ~ '^[A-Z]{2}$'),
  add column city text check (char_length(city) between 1 and 80),
  add column lat double precision check (lat between -90 and 90),
  add column lng double precision check (lng between -180 and 180),
  add constraint communities_coords_pair check ((lat is null) = (lng is null));

-- Admin list gains approval + location columns (return type changes → drop + create).
drop function if exists public.admin_communities(integer);
create function public.admin_communities(p_limit integer default 500)
returns table (
  id uuid, slug text, name text, is_public boolean, verified boolean, is_official boolean, size_tier integer,
  approval_status text, city text, created_at timestamptz, owner_email text,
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
    c.id, c.slug, c.name, c.is_public, c.verified, c.is_official, c.size_tier,
    c.approval_status, c.city, c.created_at, u.email::text,
    (select count(*) from public.community_members m where m.community_id = c.id),
    (select count(*) from public.contacts k where k.community_id = c.id),
    (select count(*) from public.events e where e.community_id = c.id),
    (select count(*) from public.community_links l where l.community_id = c.id and l.status = 'approved'),
    (select count(*) from public.community_links l where l.community_id = c.id and l.status = 'pending'),
    (select count(*) from public.community_posts p where p.community_id = c.id),
    (select count(*) from public.reports r where r.community_id = c.id and r.status in ('open', 'reviewing')),
    coalesce((select sum(x.points) from public.xp_events x where x.community_id = c.id), 0)::bigint
  from public.communities c
  left join auth.users u on u.id = c.owner_id
  order by (c.approval_status = 'pending') desc, c.created_at desc
  limit least(greatest(p_limit, 1), 2000);
end;
$$;

revoke execute on function public.admin_communities(integer) from public;
grant execute on function public.admin_communities(integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 3. Notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users (id) on delete cascade,
  kind         text not null check (char_length(kind) between 2 and 40),
  title        text not null check (char_length(title) between 1 and 160),
  body         text check (char_length(body) <= 500),
  href         text check (href ~ '^/[A-Za-z0-9/_?=&%.-]*$'),
  community_id uuid references public.communities (id) on delete cascade,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);

create index notifications_user_unread_idx on public.notifications (user_id, created_at desc) where read_at is null;
create index notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.notifications enable row level security;

create policy notifications_own_read on public.notifications
  for select to authenticated using (user_id = auth.uid());

-- Users may only mark their own notifications read; content is immutable.
create policy notifications_own_update on public.notifications
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy notifications_own_delete on public.notifications
  for delete to authenticated using (user_id = auth.uid());

revoke insert, update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

-- Defense in depth (independent of grants): only read_at may change.
create or replace function public.notifications_immutable()
returns trigger
language plpgsql
as $$
begin
  if (new.user_id, new.kind, new.title, new.body, new.href, new.community_id, new.created_at)
     is distinct from (old.user_id, old.kind, old.title, old.body, old.href, old.community_id, old.created_at) then
    raise exception 'notification_immutable' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger notifications_immutable
  before update on public.notifications
  for each row execute function public.notifications_immutable();

create or replace function public.notify_user(p_user uuid, p_kind text, p_title text, p_body text, p_href text, p_community uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, kind, title, body, href, community_id)
  select p_user, p_kind, left(p_title, 160), left(p_body, 500), p_href, p_community
  where p_user is not null;
$$;

create or replace function public.notify_admins(p_kind text, p_title text, p_body text, p_href text, p_community uuid)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, kind, title, body, href, community_id)
  select a.user_id, p_kind, left(p_title, 160), left(p_body, 500), p_href, p_community
  from public.platform_admins a;
$$;

create or replace function public.notify_community(p_community uuid, p_roles public.member_role[], p_kind text, p_title text, p_body text, p_href text, p_except uuid default null)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.notifications (user_id, kind, title, body, href, community_id)
  select m.user_id, p_kind, left(p_title, 160), left(p_body, 500), p_href, p_community
  from public.community_members m
  where m.community_id = p_community and m.role = any (p_roles)
    and (p_except is null or m.user_id <> p_except);
$$;

revoke execute on function public.notify_user(uuid, text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.notify_admins(text, text, text, text, uuid) from public, anon, authenticated;
revoke execute on function public.notify_community(uuid, public.member_role[], text, text, text, text, uuid) from public, anon, authenticated;

create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  update public.notifications
  set read_at = now()
  where user_id = auth.uid() and read_at is null and (p_ids is null or id = any (p_ids));
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.mark_notifications_read(uuid[]) from public;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;

-- Triggers ------------------------------------------------------------------

create or replace function public.trg_notify_community_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.approval_status = 'pending' then
    perform public.notify_admins('community_pending', 'Yeni topluluk onay bekliyor: ' || new.name,
      'Kurucu yeni bir topluluk açtı. İnceleyip onayla ya da reddet.', '/yonetim/topluluklar', new.id);
    perform public.notify_user(new.owner_id, 'community_submitted', 'Topluluğun incelemede: ' || new.name,
      'Teşekkürler! Ekibimiz topluluğunu inceliyor. Onaylanınca herkese açık olacak.', '/panel/' || new.slug, new.id);
  end if;
  return null;
end;
$$;

create trigger notify_community_created
  after insert on public.communities
  for each row execute function public.trg_notify_community_created();

create or replace function public.trg_notify_community_reviewed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.approval_status is distinct from old.approval_status then
    if new.approval_status = 'approved' then
      perform public.notify_community(new.id, array['owner', 'admin']::public.member_role[], 'community_approved',
        'Topluluğun onaylandı: ' || new.name, 'Artık herkese açık. Katılım linkini paylaşmaya başlayabilirsin.',
        '/c/' || new.slug);
    elsif new.approval_status = 'rejected' then
      perform public.notify_community(new.id, array['owner', 'admin']::public.member_role[], 'community_rejected',
        'Topluluğun onaylanmadı: ' || new.name, coalesce(new.rejection_reason, 'Ayrıntı için bizimle iletişime geç.'),
        '/panel/' || new.slug);
    end if;
  end if;
  if new.verified and not old.verified then
    perform public.notify_community(new.id, array['owner', 'admin']::public.member_role[], 'community_verified',
      'Onaylı rozet aldın: ' || new.name, 'Topluluğun artık turuncu onay rozetiyle görünüyor.', '/c/' || new.slug);
  end if;
  return null;
end;
$$;

create trigger notify_community_reviewed
  after update on public.communities
  for each row execute function public.trg_notify_community_reviewed();

create or replace function public.trg_notify_contact()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  if new.source = 'join_form' then
    select slug into v_slug from public.communities where id = new.community_id;
    perform public.notify_community(new.community_id, array['owner', 'admin', 'moderator']::public.member_role[],
      'join_request', 'Yeni katılım başvurusu: ' || new.full_name, 'Katılım formundan yeni bir başvuru geldi.',
      '/panel/' || v_slug);
  end if;
  return null;
end;
$$;

create trigger notify_contact
  after insert on public.contacts
  for each row execute function public.trg_notify_contact();

create or replace function public.trg_notify_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
  v_name text;
begin
  if new.role = 'member' then
    select slug, name into v_slug, v_name from public.communities where id = new.community_id;
    perform public.notify_community(new.community_id, array['owner', 'admin']::public.member_role[],
      'member_joined', 'Yeni üye: ' || v_name, 'Bir kullanıcı hesabıyla topluluğuna katıldı.', '/panel/' || v_slug, new.user_id);
    perform public.notify_user(new.user_id, 'welcome', 'Hoş geldin: ' || v_name,
      'Topluluğa katıldığın için teşekkürler. Etkinlik ve paylaşımlar burada görünecek.', '/c/' || v_slug, new.community_id);
  end if;
  return null;
end;
$$;

create trigger notify_member
  after insert on public.community_members
  for each row execute function public.trg_notify_member();

create or replace function public.trg_notify_link()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  select slug into v_slug from public.communities where id = new.community_id;
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    perform public.notify_admins('link_pending', 'Link onay bekliyor: ' || new.title,
      'Bir topluluk yeni ya da güncellenmiş bir link gönderdi.', '/yonetim/linkler', new.community_id);
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status and new.status in ('approved', 'rejected') then
    perform public.notify_community(new.community_id, array['owner', 'admin', 'moderator']::public.member_role[],
      'link_' || new.status::text,
      case when new.status = 'approved' then 'Link onaylandı: ' else 'Link reddedildi: ' end || new.title,
      coalesce(new.review_note, null), '/panel/' || v_slug || '/linkler');
  end if;
  return null;
end;
$$;

create trigger notify_link
  after insert or update of status on public.community_links
  for each row execute function public.trg_notify_link();

create or replace function public.trg_notify_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_slug text;
begin
  select slug into v_slug from public.communities where id = new.community_id;
  perform public.notify_community(new.community_id, array['owner', 'admin', 'moderator', 'member']::public.member_role[],
    'event_created', 'Yeni etkinlik: ' || new.title,
    to_char(new.starts_at at time zone 'Europe/Istanbul', 'DD.MM.YYYY HH24:MI'), '/c/' || v_slug, auth.uid());
  return null;
end;
$$;

create trigger notify_event
  after insert on public.events
  for each row execute function public.trg_notify_event();

create or replace function public.trg_notify_report()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.notify_admins('report_open', 'Yeni şikayet', left(new.description, 140), '/yonetim/sikayetler', new.community_id);
  return null;
end;
$$;

create trigger notify_report
  after insert on public.reports
  for each row execute function public.trg_notify_report();
