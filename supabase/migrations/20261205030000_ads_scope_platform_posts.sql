-- supabase/migrations/20261205030000_ads_scope_platform_posts.sql
-- 1) Sponsor/supporter placements in fixed slots, 2) community scope for the home strips,
-- 3) platform posts written by admins for the home feed.

-- ---------------------------------------------------------------------------
-- 1) Sponsor placements
-- ---------------------------------------------------------------------------
create table public.ads (
  id          uuid primary key default gen_random_uuid(),
  slot        text not null check (slot in (
                'header', 'sidebar', 'feed', 'list_top', 'list_bottom',
                'content_top', 'content_bottom', 'footer', 'popup')),
  label       text not null default 'sponsor' check (label in ('sponsor', 'destekci')),
  title       text not null check (char_length(title) between 2 and 80),
  body        text check (body is null or char_length(body) <= 200),
  image_url   text check (image_url is null or public.https_url_valid(image_url)),
  target_url  text not null check (public.https_url_valid(target_url)),
  is_active   boolean not null default true,
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz,
  sort_order  int not null default 0,
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now(),
  check (ends_at is null or ends_at > starts_at)
);
create index ads_slot_idx on public.ads (slot, is_active, sort_order);

alter table public.ads enable row level security;

create policy ads_public_read on public.ads
  for select to anon, authenticated
  using (
    (is_active and starts_at <= now() and (ends_at is null or ends_at > now()))
    or public.is_platform_admin()
  );
create policy ads_admin_insert on public.ads
  for insert to authenticated with check (public.is_platform_admin());
create policy ads_admin_update on public.ads
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy ads_admin_delete on public.ads
  for delete to authenticated using (public.is_platform_admin());

grant select on public.ads to anon, authenticated;
grant insert, update, delete on public.ads to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Community scope (yerel / ulusal / uluslararası) for directory strips
-- ---------------------------------------------------------------------------
alter table public.communities add column scope public.link_scope;
update public.communities set scope = 'national' where is_official and scope is null;
create index communities_strip_idx on public.communities (is_public, is_official, scope);

-- ---------------------------------------------------------------------------
-- 3) Platform posts (admin-authored feed items)
-- ---------------------------------------------------------------------------
create table public.platform_posts (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(title) between 2 and 120),
  body        text check (body is null or char_length(body) <= 2000),
  image_url   text check (image_url is null or public.https_url_valid(image_url)),
  link_url    text check (link_url is null or link_url ~ '^/[^/]' or public.https_url_valid(link_url)),
  pinned      boolean not null default false,
  status      text not null default 'published' check (status in ('published', 'hidden')),
  created_by  uuid references auth.users (id) on delete set null default auth.uid(),
  created_at  timestamptz not null default now()
);
create index platform_posts_feed_idx on public.platform_posts (status, pinned desc, created_at desc);

alter table public.platform_posts enable row level security;

create policy platform_posts_public_read on public.platform_posts
  for select to anon, authenticated
  using (status = 'published' or public.is_platform_admin());
create policy platform_posts_admin_insert on public.platform_posts
  for insert to authenticated with check (public.is_platform_admin());
create policy platform_posts_admin_update on public.platform_posts
  for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy platform_posts_admin_delete on public.platform_posts
  for delete to authenticated using (public.is_platform_admin());

grant select on public.platform_posts to anon, authenticated;
grant insert, update, delete on public.platform_posts to authenticated;
