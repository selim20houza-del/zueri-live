-- Konten mit Benutzername, E-Mail-Newsletter (freiwillig) und gegenseitiges Folgen (21. Dez. 2026)
--
-- 1. profiles bekommt einen Benutzernamen (@name, zum Finden und für /u/<name>)
--    und die Einwilligung für News per E-Mail. Die E-Mail-Adresse selbst bleibt dort,
--    wo Supabase sie speichert (auth.users), und wird nicht kopiert.
-- 2. Bei der Registrierung (signUp mit Passwort) schickt die App Name, Benutzername,
--    Sprache und Newsletter-Häkchen als «user_metadata» mit. Der Trigger übernimmt das
--    ins Profil, aber nur, wenn die Werte gültig sind (die Metadaten kann jeder frei setzen).
-- 3. user_follows: wer wem folgt. Folgen sich zwei gegenseitig, sind sie automatisch
--    Freunde (Tabelle friendships, Migration 0015). Das erledigt der Server (lib/follow.ts).
--    Wie bei friendships: RLS an, keine Regeln, Zugriff nur über den Server.

alter table profiles add column if not exists username text;
alter table profiles drop constraint if exists profiles_username_fmt;
alter table profiles add constraint profiles_username_fmt
  check (username is null or username ~ '^[a-z0-9][a-z0-9._]{2,19}$');
create unique index if not exists profiles_username_key on profiles (username);

alter table profiles add column if not exists newsletter boolean not null default false;
alter table profiles add column if not exists newsletter_at timestamptz;

-- Öffentliche API darf diese Spalten nicht ändern (siehe 0020: nur «prefs»). Nichts zu tun,
-- weil 0020 das Update-Recht auf Spaltenebene schon auf «prefs» beschränkt.

create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_name text := nullif(btrim(regexp_replace(coalesce(m->>'name', ''), '\s+', ' ', 'g')), '');
  v_user text := lower(nullif(btrim(coalesce(m->>'username', '')), ''));
  v_news boolean := coalesce((m->>'newsletter')::boolean, false);
begin
  if v_name is not null and char_length(v_name) not between 2 and 30 then v_name := null; end if;
  if v_user is not null and v_user !~ '^[a-z0-9][a-z0-9._]{2,19}$' then v_user := null; end if;
  if v_user is not null and exists (select 1 from profiles where username = v_user) then v_user := null; end if;
  insert into profiles (id, name, username, newsletter, newsletter_at)
    values (new.id, v_name, v_user, v_news, case when v_news then now() end)
    on conflict do nothing;
  return new;
exception when others then
  -- Ein Profil muss es immer geben, sonst scheitert die Registrierung
  insert into profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
revoke all on function private.handle_new_user() from public, anon, authenticated;

create table if not exists user_follows (
  follower_id uuid not null references auth.users on delete cascade,
  followee_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index if not exists user_follows_followee_idx on user_follows (followee_id);
alter table user_follows enable row level security;

-- Bestehende Freundschaften: die beiden folgen sich gegenseitig
insert into user_follows (follower_id, followee_id, created_at)
  select user_id, friend_id, created_at from friendships
  on conflict do nothing;
