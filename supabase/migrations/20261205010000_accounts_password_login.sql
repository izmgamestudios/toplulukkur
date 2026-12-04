-- supabase/migrations/20261205010000_accounts_password_login.sql
-- Password sign-in with e-mail OR username, without handing the app a service_role key.
--
-- * public.user_accounts: one row per auth user (username, display name, suspension flag).
-- * Username -> e-mail resolution is needed server-side to call signInWithPassword. Exposing it to
--   anon would leak members' e-mail addresses, so the RPC requires a server-only lookup secret whose
--   SHA-256 hash lives in a table nobody but the definer can read.

create schema if not exists private;
revoke all on schema private from public;

create table if not exists private.app_secrets (
  name       text primary key,
  hash       text not null,
  updated_at timestamptz not null default now()
);
revoke all on private.app_secrets from public;

create table public.user_accounts (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  username     text unique
               check (username is null or username ~ '^[a-z0-9](?:[a-z0-9_.]{1,28})[a-z0-9]$'),
  display_name text check (display_name is null or char_length(display_name) between 2 and 80),
  suspended_at timestamptz,
  suspended_reason text check (suspended_reason is null or char_length(suspended_reason) <= 300),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.user_accounts enable row level security;

create policy user_accounts_read_own on public.user_accounts
  for select to authenticated using (user_id = auth.uid() or public.is_platform_admin());

-- Members edit only their display name; username changes and suspension go through RPCs.
create policy user_accounts_update_own on public.user_accounts
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

revoke insert, update, delete on public.user_accounts from anon, authenticated;
grant select on public.user_accounts to authenticated;
grant update (display_name) on public.user_accounts to authenticated;

create or replace function public.normalize_username(p text)
returns text language sql immutable as $$
  select nullif(lower(btrim(coalesce(p, ''))), '')
$$;

-- Reserved names that would be confusing or impersonate the platform.
create or replace function public.username_is_reserved(p text)
returns boolean language sql immutable as $$
  select public.normalize_username(p) = any (array[
    'admin', 'yonetim', 'yonetici', 'destek', 'support', 'toplulukkur', 'topluluk-kur',
    'root', 'system', 'sistem', 'moderator', 'resmi', 'official', 'panel', 'giris', 'kayit'
  ])
$$;

create or replace function public.username_available(p_username text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select public.normalize_username(p_username) ~ '^[a-z0-9](?:[a-z0-9_.]{1,28})[a-z0-9]$'
     and not public.username_is_reserved(p_username)
     and not exists (
       select 1 from public.user_accounts where username = public.normalize_username(p_username)
     )
$$;
revoke all on function public.username_available(text) from public;
grant execute on function public.username_available(text) to anon, authenticated;

-- Row for every new auth user. The username requested at sign-up travels in user metadata; an
-- invalid, reserved or taken one is dropped instead of failing the sign-up.
create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  v_username text := public.normalize_username(new.raw_user_meta_data ->> 'username');
  v_display  text := nullif(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), '');
begin
  if v_username is not null and not public.username_available(v_username) then
    v_username := null;
  end if;
  if v_display is not null and char_length(v_display) not between 2 and 80 then
    v_display := null;
  end if;
  insert into public.user_accounts (user_id, username, display_name)
  values (new.id, v_username, v_display)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- Backfill accounts for users who signed up before this migration.
insert into public.user_accounts (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- A signed-in member picks or changes their username.
create or replace function public.set_username(p_username text)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_username text := public.normalize_username(p_username);
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if v_username is null or v_username !~ '^[a-z0-9](?:[a-z0-9_.]{1,28})[a-z0-9]$' then
    raise exception 'username_invalid';
  end if;
  if public.username_is_reserved(v_username) then raise exception 'username_reserved'; end if;
  insert into public.user_accounts (user_id, username) values (v_uid, v_username)
  on conflict (user_id) do update set username = excluded.username, updated_at = now();
  return v_username;
exception when unique_violation then
  raise exception 'username_taken';
end;
$$;
revoke all on function public.set_username(text) from public;
grant execute on function public.set_username(text) to authenticated;

-- Server-only: resolve "e-mail or username" to the sign-in e-mail. Returns null for unknown or
-- suspended accounts and whenever the lookup secret is missing or wrong.
create or replace function public.resolve_login_email(p_identifier text, p_secret text)
returns text
language plpgsql stable security definer set search_path = public, private
as $$
declare
  v_hash text;
  v_id text := lower(btrim(coalesce(p_identifier, '')));
  v_email text;
begin
  select hash into v_hash from private.app_secrets where name = 'login_lookup';
  if v_hash is null or p_secret is null
     or v_hash <> encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') then
    return null;
  end if;
  select u.email into v_email
  from public.user_accounts a
  join auth.users u on u.id = a.user_id
  where a.username = v_id and a.suspended_at is null;
  return v_email;
end;
$$;
revoke all on function public.resolve_login_email(text, text) from public;
grant execute on function public.resolve_login_email(text, text) to anon, authenticated;

-- True when the signed-in member is suspended; the app signs them out.
create or replace function public.my_account_suspended()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.user_accounts where user_id = auth.uid() and suspended_at is not null
  )
$$;
revoke all on function public.my_account_suspended() from public;
grant execute on function public.my_account_suspended() to authenticated;

-- Defence in depth: even if table privileges are widened later, API roles can only change the
-- display name directly. Username and suspension change only inside SECURITY DEFINER functions,
-- where current_user is the function owner.
create or replace function public.user_accounts_guard()
returns trigger language plpgsql as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' or tg_op = 'DELETE' then
      raise exception 'permission denied for user_accounts';
    end if;
    if new.user_id is distinct from old.user_id
       or new.username is distinct from old.username
       or new.suspended_at is distinct from old.suspended_at
       or new.suspended_reason is distinct from old.suspended_reason
       or new.created_at is distinct from old.created_at then
      raise exception 'permission denied for user_accounts field';
    end if;
  end if;
  if tg_op = 'UPDATE' then new.updated_at := now(); end if;
  return coalesce(new, old);
end;
$$;

create trigger user_accounts_guard
  before insert or update or delete on public.user_accounts
  for each row execute function public.user_accounts_guard();
