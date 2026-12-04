-- supabase/migrations/20261205020000_admin_members.sql
-- Platform-admin member management without a service_role key: every operation is a
-- SECURITY DEFINER RPC that first checks is_platform_admin(). Accounts are suspended, not
-- deleted, so communities and content never lose their owner silently.

create table public.admin_audit_log (
  id         bigint generated always as identity primary key,
  actor_id   uuid references auth.users (id) on delete set null,
  action     text not null,
  target_id  uuid,
  detail     jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index admin_audit_log_created_idx on public.admin_audit_log (created_at desc);
alter table public.admin_audit_log enable row level security;
create policy admin_audit_log_admin_read on public.admin_audit_log
  for select to authenticated using (public.is_platform_admin());
revoke insert, update, delete on public.admin_audit_log from anon, authenticated;
grant select on public.admin_audit_log to authenticated;

create or replace function public.admin_audit_guard()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') then
    raise exception 'permission denied for admin_audit_log';
  end if;
  return coalesce(new, old);
end;
$$;
create trigger admin_audit_guard before insert or update or delete on public.admin_audit_log
  for each row execute function public.admin_audit_guard();

create or replace function public.require_platform_admin()
returns uuid language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null or not public.is_platform_admin() then
    raise exception 'not_authorized';
  end if;
  return auth.uid();
end;
$$;
revoke all on function public.require_platform_admin() from public;

create or replace function public.admin_members(
  p_search text default null, p_limit int default 50, p_offset int default 0
)
returns table (
  user_id uuid, email text, username text, display_name text, created_at timestamptz,
  suspended_at timestamptz, suspended_reason text, is_admin boolean,
  owned_communities int, memberships int, total_count bigint
)
language plpgsql stable security definer set search_path = public
as $$
declare
  v_q text := nullif(lower(btrim(coalesce(p_search, ''))), '');
begin
  perform public.require_platform_admin();
  return query
  select a.user_id, u.email::text, a.username, a.display_name, a.created_at,
         a.suspended_at, a.suspended_reason,
         exists (select 1 from public.platform_admins pa where pa.user_id = a.user_id),
         (select count(*)::int from public.community_members m where m.user_id = a.user_id and m.role = 'owner'),
         (select count(*)::int from public.community_members m where m.user_id = a.user_id),
         count(*) over ()
  from public.user_accounts a
  join auth.users u on u.id = a.user_id
  where v_q is null
     or lower(u.email) like '%' || v_q || '%'
     or a.username like '%' || v_q || '%'
     or lower(coalesce(a.display_name, '')) like '%' || v_q || '%'
  order by a.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 200)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;
revoke all on function public.admin_members(text, int, int) from public;
grant execute on function public.admin_members(text, int, int) to authenticated;

create or replace function public.admin_member_communities(p_user uuid)
returns table (community_id uuid, slug text, name text, role public.member_role, joined_at timestamptz)
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.require_platform_admin();
  return query
  select c.id, c.slug, c.name, m.role, m.joined_at
  from public.community_members m join public.communities c on c.id = m.community_id
  where m.user_id = p_user
  order by m.joined_at desc;
end;
$$;
revoke all on function public.admin_member_communities(uuid) from public;
grant execute on function public.admin_member_communities(uuid) to authenticated;

create or replace function public.admin_update_member(
  p_user uuid, p_display_name text, p_username text
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := public.require_platform_admin();
  v_username text := public.normalize_username(p_username);
  v_display text := nullif(btrim(coalesce(p_display_name, '')), '');
begin
  if v_username is not null and v_username !~ '^[a-z0-9](?:[a-z0-9_.]{1,28})[a-z0-9]$' then
    raise exception 'username_invalid';
  end if;
  if v_display is not null and char_length(v_display) not between 2 and 80 then
    raise exception 'display_name_invalid';
  end if;
  update public.user_accounts
     set username = v_username, display_name = v_display
   where user_id = p_user;
  if not found then raise exception 'member_not_found'; end if;
  insert into public.admin_audit_log (actor_id, action, target_id, detail)
  values (v_actor, 'member_update', p_user, jsonb_build_object('username', v_username));
exception when unique_violation then
  raise exception 'username_taken';
end;
$$;
revoke all on function public.admin_update_member(uuid, text, text) from public;
grant execute on function public.admin_update_member(uuid, text, text) to authenticated;

create or replace function public.admin_set_member_suspended(
  p_user uuid, p_suspended boolean, p_reason text default null
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := public.require_platform_admin();
begin
  if p_user = v_actor then raise exception 'cannot_suspend_self'; end if;
  if p_suspended and exists (select 1 from public.platform_admins where user_id = p_user) then
    raise exception 'cannot_suspend_admin';
  end if;
  update public.user_accounts
     set suspended_at = case when p_suspended then coalesce(suspended_at, now()) else null end,
         suspended_reason = case when p_suspended then nullif(left(btrim(coalesce(p_reason, '')), 300), '') else null end
   where user_id = p_user;
  if not found then raise exception 'member_not_found'; end if;
  insert into public.admin_audit_log (actor_id, action, target_id, detail)
  values (v_actor, case when p_suspended then 'member_suspend' else 'member_unsuspend' end, p_user,
          jsonb_build_object('reason', p_reason));
end;
$$;
revoke all on function public.admin_set_member_suspended(uuid, boolean, text) from public;
grant execute on function public.admin_set_member_suspended(uuid, boolean, text) to authenticated;

create or replace function public.admin_set_platform_admin(p_user uuid, p_is_admin boolean)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := public.require_platform_admin();
begin
  if not exists (select 1 from public.user_accounts where user_id = p_user) then
    raise exception 'member_not_found';
  end if;
  if p_is_admin then
    if exists (select 1 from public.user_accounts where user_id = p_user and suspended_at is not null) then
      raise exception 'member_suspended';
    end if;
    insert into public.platform_admins (user_id) values (p_user) on conflict do nothing;
  else
    if p_user = v_actor then raise exception 'cannot_demote_self'; end if;
    delete from public.platform_admins where user_id = p_user;
  end if;
  insert into public.admin_audit_log (actor_id, action, target_id, detail)
  values (v_actor, case when p_is_admin then 'admin_grant' else 'admin_revoke' end, p_user, '{}'::jsonb);
end;
$$;
revoke all on function public.admin_set_platform_admin(uuid, boolean) from public;
grant execute on function public.admin_set_platform_admin(uuid, boolean) to authenticated;

-- Community role of a member. Ownership is not transferable here: a community keeps its founder.
create or replace function public.admin_set_community_role(
  p_community uuid, p_user uuid, p_role public.member_role
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_actor uuid := public.require_platform_admin();
  v_current public.member_role;
begin
  if p_role = 'owner' then raise exception 'owner_not_assignable'; end if;
  select role into v_current from public.community_members
   where community_id = p_community and user_id = p_user;
  if v_current is null then raise exception 'membership_not_found'; end if;
  if v_current = 'owner' then raise exception 'owner_role_locked'; end if;
  update public.community_members set role = p_role
   where community_id = p_community and user_id = p_user;
  insert into public.admin_audit_log (actor_id, action, target_id, detail)
  values (v_actor, 'community_role', p_user,
          jsonb_build_object('community', p_community, 'from', v_current, 'to', p_role));
end;
$$;
revoke all on function public.admin_set_community_role(uuid, uuid, public.member_role) from public;
grant execute on function public.admin_set_community_role(uuid, uuid, public.member_role) to authenticated;

-- Single member by id (detail page).
create or replace function public.admin_member(p_user uuid)
returns table (
  user_id uuid, email text, username text, display_name text, created_at timestamptz,
  suspended_at timestamptz, suspended_reason text, is_admin boolean,
  owned_communities int, memberships int, total_count bigint
)
language plpgsql stable security definer set search_path = public
as $$
begin
  perform public.require_platform_admin();
  return query
  select a.user_id, u.email::text, a.username, a.display_name, a.created_at,
         a.suspended_at, a.suspended_reason,
         exists (select 1 from public.platform_admins pa where pa.user_id = a.user_id),
         (select count(*)::int from public.community_members m where m.user_id = a.user_id and m.role = 'owner'),
         (select count(*)::int from public.community_members m where m.user_id = a.user_id),
         1::bigint
  from public.user_accounts a
  join auth.users u on u.id = a.user_id
  where a.user_id = p_user;
end;
$$;
revoke all on function public.admin_member(uuid) from public;
grant execute on function public.admin_member(uuid) to authenticated;
