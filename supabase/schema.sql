-- ΛSTΞRYN · banco de dados (Supabase). Cole TUDO no SQL Editor e clique em Run.

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nick text not null default '' check (char_length(nick) <= 20),
  game_uid text not null default '' check (char_length(game_uid) <= 20),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 30),
  tag text not null default '' check (char_length(tag) <= 8),
  captain_id uuid not null references profiles(id) on delete cascade,
  invite_code text not null unique default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table if not exists team_members (
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  primary key (team_id, user_id),
  unique (user_id)
);

create table if not exists registrations (
  id uuid primary key default gen_random_uuid(),
  scrim_id text not null check (char_length(scrim_id) <= 40),
  team text not null check (char_length(team) between 1 and 30),
  captain text not null check (char_length(captain) <= 20),
  uid text not null check (char_length(uid) <= 20),
  contact text not null check (char_length(contact) <= 40),
  lineup text not null check (char_length(lineup) <= 160),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  team_id uuid references teams(id) on delete set null,
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create unique index if not exists registrations_unique on registrations (scrim_id, lower(team));

create table if not exists challenges (
  id uuid primary key default gen_random_uuid(),
  guild text not null check (char_length(guild) <= 40),
  tag text not null check (char_length(tag) <= 8),
  captain text not null check (char_length(captain) <= 20),
  contact text not null check (char_length(contact) <= 40),
  date text not null check (char_length(date) <= 10),
  format text not null check (char_length(format) <= 30),
  message text not null default '' check (char_length(message) <= 400),
  status text not null default 'pending' check (status in ('pending','done')),
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists join_applications (
  id uuid primary key default gen_random_uuid(),
  nick text not null check (char_length(nick) <= 20),
  uid text not null check (char_length(uid) <= 20),
  role text not null check (char_length(role) <= 30),
  rank text not null check (char_length(rank) <= 30),
  discord text not null check (char_length(discord) <= 40),
  avail text not null check (char_length(avail) <= 60),
  why text not null check (char_length(why) <= 400),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  user_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);

create table if not exists site_config (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Funções auxiliares
create or replace function is_admin() returns boolean
language sql security definer set search_path = public stable as
$$ select coalesce((select is_admin from profiles where id = auth.uid()), false) $$;

create or replace function my_team_ids() returns setof uuid
language sql security definer set search_path = public stable as
$$ select team_id from team_members where user_id = auth.uid() $$;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, nick, game_uid)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'nick', ''), 20),
          left(coalesce(new.raw_user_meta_data->>'game_uid', ''), 20));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create or replace function create_team(p_name text, p_tag text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then raise exception 'already in team'; end if;
  insert into teams (name, tag, captain_id) values (trim(p_name), trim(coalesce(p_tag, '')), auth.uid()) returning id into t;
  insert into team_members (team_id, user_id) values (t, auth.uid());
  return t;
end $$;

create or replace function join_team(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then raise exception 'already in team'; end if;
  select id into t from teams where invite_code = upper(trim(p_code));
  if t is null then raise exception 'invalid code'; end if;
  insert into team_members (team_id, user_id) values (t, auth.uid());
  return t;
end $$;

-- Contagem pública de vagas (sem expor dados dos times)
create or replace view registration_counts as
  select scrim_id, count(*)::int as total from registrations where status <> 'rejected' group by scrim_id;
grant select on registration_counts to anon, authenticated;

-- Segurança (RLS): ninguém lê nada além do que precisa
alter table profiles enable row level security;
alter table teams enable row level security;
alter table team_members enable row level security;
alter table registrations enable row level security;
alter table challenges enable row level security;
alter table join_applications enable row level security;
alter table site_config enable row level security;

create policy profiles_select on profiles for select to authenticated
  using (id = auth.uid() or is_admin() or id in (select user_id from team_members where team_id in (select my_team_ids())));
create policy profiles_update_own on profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
revoke update on profiles from anon, authenticated;
grant update (nick, game_uid) on profiles to authenticated;   -- ninguém vira ADM sozinho

create policy teams_select on teams for select to authenticated
  using (id in (select my_team_ids()) or is_admin());
create policy teams_update_captain on teams for update to authenticated
  using (captain_id = auth.uid()) with check (captain_id = auth.uid());

create policy tm_select on team_members for select to authenticated
  using (team_id in (select my_team_ids()) or is_admin());
create policy tm_delete on team_members for delete to authenticated
  using (user_id = auth.uid() or team_id in (select id from teams where captain_id = auth.uid()));

create policy teams_admin_delete on teams for delete to authenticated using (is_admin());

create policy reg_insert on registrations for insert to anon, authenticated
  with check (user_id is not distinct from auth.uid() and status = 'pending'
              and (team_id is null or team_id in (select my_team_ids())));
create policy reg_select on registrations for select to authenticated
  using (is_admin() or user_id = auth.uid() or team_id in (select my_team_ids()));
create policy reg_update on registrations for update to authenticated using (is_admin()) with check (is_admin());
create policy reg_delete on registrations for delete to authenticated using (is_admin());

create policy ch_insert on challenges for insert to anon, authenticated
  with check (user_id is not distinct from auth.uid() and status = 'pending');
create policy ch_select on challenges for select to authenticated using (is_admin() or user_id = auth.uid());
create policy ch_update on challenges for update to authenticated using (is_admin()) with check (is_admin());
create policy ch_delete on challenges for delete to authenticated using (is_admin());

create policy ja_insert on join_applications for insert to anon, authenticated
  with check (user_id is not distinct from auth.uid() and status = 'pending');
create policy ja_select on join_applications for select to authenticated using (is_admin() or user_id = auth.uid());
create policy ja_update on join_applications for update to authenticated using (is_admin()) with check (is_admin());
create policy ja_delete on join_applications for delete to authenticated using (is_admin());

create policy cfg_select on site_config for select using (true);
create policy cfg_write on site_config for all to authenticated using (is_admin()) with check (is_admin());
