-- Place to be: Datenbank-Schema (Supabase / Postgres)
-- Im Supabase-Dashboard unter "SQL Editor" ausführen, danach supabase/seed.sql für Beispieldaten.

create extension if not exists pgcrypto;

do $$ begin
  create type category as enum ('party', 'run', 'shop', 'concert');
exception when duplicate_object then null; end $$;
do $$ begin
  create type event_status as enum ('pending', 'published', 'rejected');
exception when duplicate_object then null; end $$;

-- Orte
create table if not exists venues (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  address text not null,
  district text not null default '',
  lat double precision not null,
  lng double precision not null,
  stop text
);

-- Veranstalter
create table if not exists organizers (
  slug text primary key,
  name text not null,
  about_de text not null default '',
  about_en text not null default '',
  website text,
  instagram text,
  owner_id uuid references auth.users on delete set null
);

-- DJs, Bands, Acts
create table if not exists artists (
  slug text primary key,
  name text not null,
  genres text[] not null default '{}',
  origin text,
  bio_de text not null default '',
  bio_en text not null default '',
  instagram text,
  soundcloud text,
  spotify text
);

-- Events
create table if not exists events (
  id text primary key default gen_random_uuid()::text,
  category category not null,
  title_de text not null,
  title_en text not null default '',
  desc_de text not null default '',
  desc_en text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  venue_id text not null references venues,
  organizer_slug text not null references organizers,
  price_de text not null default '',
  price_en text not null default '',
  is_free boolean not null default false,
  genres text[] not null default '{}',
  details jsonb not null default '[]',
  ticket_url text,
  status event_status not null default 'pending',
  going_base int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists events_starts_idx on events (status, starts_at);

create table if not exists event_artists (
  event_id text not null references events on delete cascade,
  artist_slug text not null references artists on delete cascade,
  role_de text not null default '',
  role_en text not null default '',
  position int not null default 0,
  primary key (event_id, artist_slug)
);

-- Nutzerprofile (wird beim Registrieren automatisch angelegt)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  is_admin boolean not null default false,
  prefs jsonb,
  created_at timestamptz not null default now()
);

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from profiles where id = auth.uid()), false)
$$;

-- Merken, Ich gehe hin, Folgen
create table if not exists favorites (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  event_id text not null references events on delete cascade,
  primary key (user_id, event_id)
);
create table if not exists attendances (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  event_id text not null references events on delete cascade,
  primary key (user_id, event_id)
);
create table if not exists follows (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  target text not null, -- 'dj:<slug>' oder 'org:<slug>'
  primary key (user_id, target)
);

-- Eingereichte Events von Veranstaltern (werden im Admin-Bereich geprüft)
create table if not exists submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  contact_name text not null,
  contact_email text not null,
  organizer_name text not null,
  category category not null,
  title text not null,
  description text not null default '',
  date date not null,
  start_time text not null,
  end_time text not null,
  venue_name text not null,
  venue_address text not null,
  price text not null default '',
  lineup text not null default '',
  genres text[] not null default '{}',
  ticket_url text,
  instagram text,
  event_id text references events on delete set null
);

-- Anzahl "gehen hin" pro Event (ohne zu zeigen, wer)
create or replace view event_going as
  select e.id as event_id, e.going_base + count(a.user_id)::int as going
  from events e left join attendances a on a.event_id = e.id
  group by e.id;
grant select on event_going to anon, authenticated;

-- Row Level Security
alter table venues enable row level security;
alter table organizers enable row level security;
alter table artists enable row level security;
alter table events enable row level security;
alter table event_artists enable row level security;
alter table profiles enable row level security;
alter table favorites enable row level security;
alter table attendances enable row level security;
alter table follows enable row level security;
alter table submissions enable row level security;

drop policy if exists "read venues" on venues;
create policy "read venues" on venues for select using (true);
drop policy if exists "admin venues" on venues;
create policy "admin venues" on venues for all using (is_admin()) with check (is_admin());

drop policy if exists "read organizers" on organizers;
create policy "read organizers" on organizers for select using (true);
drop policy if exists "admin organizers" on organizers;
create policy "admin organizers" on organizers for all using (is_admin()) with check (is_admin());

drop policy if exists "read artists" on artists;
create policy "read artists" on artists for select using (true);
drop policy if exists "admin artists" on artists;
create policy "admin artists" on artists for all using (is_admin()) with check (is_admin());

drop policy if exists "read published events" on events;
create policy "read published events" on events for select using (status = 'published' or is_admin());
drop policy if exists "admin events" on events;
create policy "admin events" on events for all using (is_admin()) with check (is_admin());

drop policy if exists "read lineups" on event_artists;
create policy "read lineups" on event_artists for select using (true);
drop policy if exists "admin lineups" on event_artists;
create policy "admin lineups" on event_artists for all using (is_admin()) with check (is_admin());

drop policy if exists "own profile" on profiles;
create policy "own profile" on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists "update own profile" on profiles;
-- Nutzer dürfen nur ihre Vorlieben ändern, nicht sich selbst zum Admin machen
create policy "update own profile" on profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select p.is_admin from profiles p where p.id = auth.uid()));

drop policy if exists "own favorites" on favorites;
create policy "own favorites" on favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own attendances" on attendances;
create policy "own attendances" on attendances for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own follows" on follows;
create policy "own follows" on follows for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "anyone can submit" on submissions;
create policy "anyone can submit" on submissions for insert with check (status = 'pending' and event_id is null);
drop policy if exists "admin submissions" on submissions;
create policy "admin submissions" on submissions for all using (is_admin()) with check (is_admin());
