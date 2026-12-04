-- supabase/migrations/20261204010000_admin_dashboard.sql
-- Topluluk Kur — platform admin dashboard: auto-grant by verified e-mail + admin-only RPCs.

-- ---------------------------------------------------------------------------
-- Admin e-mail allowlist. A user whose e-mail is listed becomes a platform admin as soon as the
-- address is VERIFIED (magic link / OTP proves ownership). Add more admins with one insert.
-- ---------------------------------------------------------------------------
create table public.platform_admin_emails (
  email      text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);

alter table public.platform_admin_emails enable row level security;
-- No policies: only SECURITY DEFINER functions and the service role can read or change it.

insert into public.platform_admin_emails (email) values ('izmgamestudios@gmail.com');

create or replace function public.grant_platform_admin_by_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null
     and exists (select 1 from public.platform_admin_emails e where e.email = lower(new.email)) then
    insert into public.platform_admins (user_id) values (new.id) on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

create trigger on_auth_user_admin_grant
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.grant_platform_admin_by_email();

-- Backfill: admins who already signed in before this migration.
insert into public.platform_admins (user_id)
select u.id
from auth.users u
join public.platform_admin_emails e on e.email = lower(u.email)
where u.email_confirmed_at is not null
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------------
-- Admin RPCs. Every one checks is_platform_admin() first; SECURITY DEFINER lets them aggregate
-- across all communities (RLS would otherwise limit the admin to their own).
-- ---------------------------------------------------------------------------
create or replace function public.assert_platform_admin()
returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_platform_admin() then
    raise exception 'not_platform_admin' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.admin_overview()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_week   date := date_trunc('week', now() at time zone 'Europe/Istanbul')::date;
  v_result json;
begin
  perform public.assert_platform_admin();

  select json_build_object(
    'communities_total', (select count(*) from communities),
    'communities_public', (select count(*) from communities where is_public),
    'founders', (select count(distinct owner_id) from communities),
    'member_accounts', (select count(*) from community_members),
    'contacts_total', (select count(*) from contacts),
    'contacts_7d', (select count(*) from contacts where created_at > now() - interval '7 days'),
    'contacts_with_consent', (select count(*) from contacts where consent_at is not null),
    'contacts_by_stage', (
      select coalesce(json_object_agg(stage, n), '{}'::json)
      from (select stage::text, count(*) as n from contacts group by stage) s
    ),
    'events_total', (select count(*) from events),
    'events_30d', (select count(*) from events where starts_at between now() - interval '30 days' and now()),
    'attendance_total', (select count(*) from event_attendance),
    'links_pending', (select count(*) from community_links where status = 'pending'),
    'links_approved', (select count(*) from community_links where status = 'approved'),
    'links_rejected', (select count(*) from community_links where status = 'rejected'),
    'clicks_30d', (
      select coalesce(sum(clicks), 0) from link_clicks_daily
      where day > (now() at time zone 'Europe/Istanbul')::date - 30
    ),
    'xp_total', (select coalesce(sum(points), 0) from xp_events),
    'weekly', (
      select json_agg(json_build_object(
        'week', w.week,
        'communities', (
          select count(*) from communities c
          where date_trunc('week', c.created_at at time zone 'Europe/Istanbul')::date = w.week
        ),
        'contacts', (
          select count(*) from contacts c
          where date_trunc('week', c.created_at at time zone 'Europe/Istanbul')::date = w.week
        )
      ) order by w.week)
      from (select (v_week - 7 * g)::date as week from generate_series(0, 7) g) w
    )
  ) into v_result;

  return v_result;
end;
$$;

create or replace function public.admin_communities(p_limit int default 200)
returns table (
  id uuid,
  slug text,
  name text,
  is_public boolean,
  created_at timestamptz,
  owner_email text,
  members bigint,
  contacts bigint,
  events bigint,
  links_approved bigint,
  links_pending bigint,
  xp bigint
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
    c.id, c.slug, c.name, c.is_public, c.created_at,
    u.email::text,
    (select count(*) from community_members m where m.community_id = c.id),
    (select count(*) from contacts k where k.community_id = c.id),
    (select count(*) from events e where e.community_id = c.id),
    (select count(*) from community_links l where l.community_id = c.id and l.status = 'approved'),
    (select count(*) from community_links l where l.community_id = c.id and l.status = 'pending'),
    (select coalesce(sum(x.points), 0)::bigint from xp_events x where x.community_id = c.id)
  from communities c
  left join auth.users u on u.id = c.owner_id
  order by c.created_at desc
  limit least(greatest(coalesce(p_limit, 200), 1), 1000);
end;
$$;

create or replace function public.admin_set_community_visibility(p_community uuid, p_public boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.assert_platform_admin();
  update communities set is_public = p_public where id = p_community;
  if not found then
    raise exception 'community_not_found' using errcode = 'P0002';
  end if;
end;
$$;

revoke execute on function public.assert_platform_admin() from public, anon;
revoke execute on function public.admin_overview() from public, anon;
revoke execute on function public.admin_communities(int) from public, anon;
revoke execute on function public.admin_set_community_visibility(uuid, boolean) from public, anon;
grant execute on function public.admin_overview() to authenticated;
grant execute on function public.admin_communities(int) to authenticated;
grant execute on function public.admin_set_community_visibility(uuid, boolean) to authenticated;
