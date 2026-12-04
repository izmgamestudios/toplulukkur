-- supabase/migrations/20261204020000_content_menu_roles.sql
-- Topluluk Kur — community detail content (text / image URL / video URL), admin-managed mega menu,
-- member accounts (join/leave), platform-admin moderation rights.

-- ---------------------------------------------------------------------------
-- URL validators (immutable → usable in CHECK constraints)
-- ---------------------------------------------------------------------------
-- Plain https URL without credentials in the authority part.
create or replace function public.https_url_valid(p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_url ~* '^https://[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+(:[0-9]{2,5})?(/[^[:space:]]*)?$'
     and char_length(p_url) <= 2048;
$$;

-- Videos are embedded, so only providers we know how to embed safely are accepted.
create or replace function public.video_url_valid(p_url text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select p_url ~* '^https://((www\.|m\.)?youtube\.com/(watch\?v=|shorts/)[A-Za-z0-9_-]{6,}|youtu\.be/[A-Za-z0-9_-]{6,}|(www\.)?vimeo\.com/[0-9]{3,})([?&#][^[:space:]]*)?$';
$$;

-- ---------------------------------------------------------------------------
-- Community profile fields
-- ---------------------------------------------------------------------------
alter table public.communities
  add column cover_url text check (cover_url is null or public.https_url_valid(cover_url)),
  add column about text check (char_length(about) <= 5000);

-- Platform admins may edit any community (moderation); owners/admins keep their own policy.
create policy communities_platform_admin_update on public.communities
  for update to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Contacts created by a logged-in member joining with their account.
alter table public.contacts drop constraint contacts_source_check;
alter table public.contacts
  add constraint contacts_source_check check (source in ('manual', 'join_form', 'import', 'account'));

-- ---------------------------------------------------------------------------
-- Community posts: text, gallery images (URL) and videos (YouTube/Vimeo URL)
-- ---------------------------------------------------------------------------
create table public.community_posts (
  id           uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  kind         text not null check (kind in ('text', 'image', 'video')),
  title        text check (char_length(title) between 1 and 120),
  body         text check (char_length(body) <= 5000),
  media_url    text,
  status       text not null default 'published' check (status in ('published', 'hidden')),
  created_by   uuid references auth.users (id) on delete set null default auth.uid(),
  created_at   timestamptz not null default now(),
  constraint community_posts_shape check (
    (kind = 'text' and media_url is null and body is not null and char_length(body) >= 2)
    or (kind = 'image' and media_url is not null and public.https_url_valid(media_url))
    or (kind = 'video' and media_url is not null and public.video_url_valid(media_url))
  )
);
create index community_posts_feed_idx on public.community_posts (community_id, status, created_at desc);

alter table public.community_posts enable row level security;

create policy posts_read on public.community_posts
  for select to anon, authenticated
  using (
    -- Published: everyone for public communities, members for private ones.
    (
      status = 'published'
      and (
        exists (select 1 from public.communities c where c.id = community_id and c.is_public)
        or public.has_community_role(community_id, array['owner', 'admin', 'moderator', 'member']::public.member_role[])
      )
    )
    -- Hidden (moderated): only community staff and platform admins.
    or public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    or public.is_platform_admin()
  );

create policy posts_staff_insert on public.community_posts
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
  );

create policy posts_staff_or_admin_update on public.community_posts
  for update to authenticated
  using (
    public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    or public.is_platform_admin()
  )
  with check (
    public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    or public.is_platform_admin()
  );

create policy posts_staff_or_admin_delete on public.community_posts
  for delete to authenticated
  using (
    public.has_community_role(community_id, array['owner', 'admin', 'moderator']::public.member_role[])
    or public.is_platform_admin()
  );

-- Posting content is real community work: small XP, capped.
create or replace function public.posts_xp_trigger()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.award_xp(new.community_id, coalesce(auth.uid(), new.created_by), 'post_published', 5, 10);
  return new;
end;
$$;

create trigger community_posts_xp
  after insert on public.community_posts
  for each row execute function public.posts_xp_trigger();

-- ---------------------------------------------------------------------------
-- Mega menu items (admin-managed): icon from a fixed set OR a thumbnail image URL
-- ---------------------------------------------------------------------------
create table public.nav_items (
  id          uuid primary key default gen_random_uuid(),
  group_label text not null check (char_length(group_label) between 2 and 40),
  title       text not null check (char_length(title) between 2 and 60),
  description text check (char_length(description) <= 120),
  href        text not null check (
    (href ~ '^/[A-Za-z0-9/_?=&#%.-]*$' and href !~ '^//') or public.https_url_valid(href)
  ),
  icon        text check (icon in ('compass', 'map', 'chart', 'grid', 'users', 'calendar', 'link', 'qr', 'book', 'star', 'globe', 'pin', 'heart', 'home')),
  image_url   text check (image_url is null or public.https_url_valid(image_url)),
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
create index nav_items_order_idx on public.nav_items (is_active, group_label, sort_order);

alter table public.nav_items enable row level security;

create policy nav_items_read on public.nav_items
  for select to anon, authenticated
  using (is_active or public.is_platform_admin());

create policy nav_items_admin_insert on public.nav_items
  for insert to authenticated with check (public.is_platform_admin());
create policy nav_items_admin_update on public.nav_items
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy nav_items_admin_delete on public.nav_items
  for delete to authenticated using (public.is_platform_admin());

insert into public.nav_items (group_label, title, description, href, icon, sort_order) values
  ('Keşfet', 'Topluluk haritası', 'Yakınındaki buluşma noktaları', '/harita', 'map', 10),
  ('Keşfet', 'Yerel topluluklar', 'Şehrindeki gruplar', '/linkler?kapsam=local', 'pin', 20),
  ('Keşfet', 'Ulusal topluluklar', 'Ülke çapındaki kanallar', '/linkler?kapsam=national', 'compass', 30),
  ('Keşfet', 'Uluslararası', 'Sınır tanımayan topluluklar', '/linkler?kapsam=international', 'globe', 40),
  ('Öğren', 'Sivil toplum raporu', 'Dernek, vakıf ve STK verileri', '/raporlar', 'chart', 10),
  ('Öğren', 'Nasıl çalışır?', 'Kurucu Kampı ve seviyeler', '/hakkimizda', 'book', 20),
  ('Öğren', 'Sık sorulan sorular', 'Linkler, QR, KVKK', '/sss', 'star', 30);

-- ---------------------------------------------------------------------------
-- Member accounts: a logged-in user joins a public community as 'member'
-- ---------------------------------------------------------------------------
create or replace function public.join_community(p_slug text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_cid   uuid;
  v_email text;
  v_role  public.member_role;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select c.id into v_cid from public.communities c where c.slug = lower(trim(p_slug)) and c.is_public;
  if v_cid is null then
    raise exception 'community_not_found' using errcode = 'P0002';
  end if;

  select m.role into v_role from public.community_members m where m.community_id = v_cid and m.user_id = v_uid;
  if v_role is not null then
    return v_role::text;
  end if;

  insert into public.community_members (community_id, user_id, role) values (v_cid, v_uid, 'member');

  select u.email into v_email from auth.users u where u.id = v_uid;
  insert into public.contacts (community_id, user_id, full_name, email, stage, source, consent_at)
  values (
    v_cid, v_uid,
    coalesce(nullif(split_part(coalesce(v_email, ''), '@', 1), ''), 'Üye'),
    lower(v_email), 'member', 'account', now()
  )
  on conflict (community_id, lower(email)) where email is not null
  do update set user_id = excluded.user_id,
                stage = case when public.stage_rank(public.contacts.stage) < public.stage_rank('member') then 'member'::public.lifecycle_stage else public.contacts.stage end;

  return 'member';
end;
$$;

create or replace function public.leave_community(p_slug text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cid uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select c.id into v_cid from public.communities c where c.slug = lower(trim(p_slug));
  -- Owners cannot leave their own community (it would become ownerless).
  delete from public.community_members m
  where m.community_id = v_cid and m.user_id = auth.uid() and m.role <> 'owner';
end;
$$;

revoke execute on function public.join_community(text) from public, anon;
revoke execute on function public.leave_community(text) from public, anon;
grant execute on function public.join_community(text) to authenticated;
grant execute on function public.leave_community(text) to authenticated;

-- Admin moderation list of posts across communities.
create or replace function public.admin_posts(p_status text default null, p_limit int default 200)
returns table (
  id uuid, community_slug text, community_name text, kind text, title text, body text,
  media_url text, status text, created_at timestamptz, author_email text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_admin();
  return query
  select p.id, c.slug, c.name, p.kind, p.title, p.body, p.media_url, p.status, p.created_at, u.email::text
  from community_posts p
  join communities c on c.id = p.community_id
  left join auth.users u on u.id = p.created_by
  where p_status is null or p.status = p_status
  order by p.created_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 1000);
end;
$$;

revoke execute on function public.admin_posts(text, int) from public, anon;
grant execute on function public.admin_posts(text, int) to authenticated;
