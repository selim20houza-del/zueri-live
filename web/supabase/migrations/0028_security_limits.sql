-- Sicherheits-Check 25. Dez. 2026: Grenzen für alles, was man über die öffentliche API direkt speichern kann.
--
-- 1. Einreichungen: Mengenlimit pro Person (bisher unbegrenzt, auch ohne Login).
-- 2. Push-Anmeldungen: Limit pro Person, Geräte die immer wieder scheitern werden gelöscht.
-- 3. Profil-Vorlieben und Folgen-Liste: Grösse, Format und Anzahl begrenzt.
-- 4. Veranstalter-Profil: Instagram nur als gültiger Name (wie bei DJs), nicht als beliebiger Link.
-- 5. Kommentare nur bei veröffentlichten Events und nicht unter dem Namen der App.
-- 6. Line-ups nur bei veröffentlichten Events lesbar.

-- 0. Zähler pro Person --------------------------------------------------------------------
-- Ohne Login zählt die IP-Adresse, damit nicht eine Person das Limit für alle aufbraucht (Strix, 26. Dez.).
-- Gespeichert wird nur ein Hash mit geheimem Zusatz, höchstens zwei Tage lang (rate_purge in der Büro-Runde).
create table if not exists private.rate_salt (one boolean primary key default true check (one), salt text not null);
insert into private.rate_salt (salt) values (gen_random_uuid()::text || gen_random_uuid()::text) on conflict do nothing;
create table if not exists private.rate_hits (kind text not null, source text not null, at timestamptz not null default now());
create index if not exists rate_hits_idx on private.rate_hits (kind, source, at);
create index if not exists rate_hits_at_idx on private.rate_hits (at);
alter table private.rate_salt enable row level security;
alter table private.rate_hits enable row level security;
revoke all on private.rate_salt, private.rate_hits from public, anon, authenticated;

-- true: noch erlaubt (und gezählt). false: Limit der letzten 24 Stunden erreicht.
create or replace function private.rate_take(p_kind text, p_ip text, p_max int) returns boolean
language plpgsql security definer set search_path = public as $$
declare ip inet; src text;
begin
  begin
    ip := nullif(btrim(p_ip), '')::inet;
  exception when others then
    ip := null;
  end;
  if ip is null then return null; end if;
  -- IPv6: ein Anschluss hat ein ganzes /64-Netz
  if family(ip) = 6 then ip := network(set_masklen(ip, 64)); end if;
  select encode(sha256(convert_to(salt || p_kind || ip::text, 'UTF8')), 'hex') into src from private.rate_salt;
  perform pg_advisory_xact_lock(hashtextextended(src, 0));
  if (select count(*) from private.rate_hits h where h.kind = p_kind and h.source = src and h.at > now() - interval '1 day') >= p_max then
    return false;
  end if;
  insert into private.rate_hits (kind, source) values (p_kind, src);
  return true;
end $$;
revoke all on function private.rate_take(text, text, int) from public, anon, authenticated;

-- Adresse der Anfrage an die öffentliche API. cf-connecting-ip setzt Cloudflare selbst;
-- den Anfang von x-forwarded-for könnte man fälschen, deshalb nicht verwendet.
create or replace function private.request_ip() returns text
language sql stable set search_path = public as $$
  select nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip'
$$;
revoke all on function private.request_ip() from public, anon, authenticated;

-- Für den App-Server (geheimer Schlüssel): Dort kommt die Adresse vom Besucher über Vercel.
create or replace function public.rate_take(p_kind text, p_ip text, p_max int) returns boolean
language sql security definer set search_path = public as $$ select private.rate_take(p_kind, p_ip, p_max) $$;
revoke all on function public.rate_take(text, text, int) from public, anon, authenticated;
grant execute on function public.rate_take(text, text, int) to service_role;

create or replace function public.rate_purge() returns void
language sql security definer set search_path = public as $$ delete from private.rate_hits where at < now() - interval '1 day' $$;
revoke all on function public.rate_purge() from public, anon, authenticated;
grant execute on function public.rate_purge() to service_role;

-- 1. Einreichungen ------------------------------------------------------------------------
-- Mit Login: 20 pro Tag und Konto. Ohne Login über das Formular: der App-Server zählt pro Person
-- (submit/actions.ts) und speichert mit dem geheimen Schlüssel. Ohne Login direkt über die API:
-- 10 pro Person und 100 für alle zusammen. Dieses Gesamtlimit betrifft das Formular nicht.
create or replace function private.submission_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  if new.user_id is not null then
    if (select count(*) from submissions s where s.user_id = new.user_id and s.created_at > now() - interval '1 day') >= 20 then
      raise exception 'too many submissions';
    end if;
  elsif current_setting('role', true) is distinct from 'service_role' then
    if private.rate_take('submit', private.request_ip(), 10) is false
       or (select count(*) from private.rate_hits h where h.kind = 'submit-api' and h.at > now() - interval '1 day') >= 100 then
      raise exception 'too many submissions';
    end if;
    insert into private.rate_hits (kind, source) values ('submit-api', '');
  end if;
  return new;
end $$;
revoke all on function private.submission_limit() from public, anon, authenticated;
drop trigger if exists submissions_limit on submissions;
create trigger submissions_limit before insert on submissions
  for each row execute function private.submission_limit();
create index if not exists submissions_created_idx on submissions (created_at);

-- 2. Push-Anmeldungen ---------------------------------------------------------------------
-- Höchstens 50 neue Geräte pro Person (Anschluss) und Tag, als Notbremse 2000 pro Stunde für alle.
-- Bereits angemeldete Geräte melden sich regelmässig neu (Folgen-Liste, Sprache); das zählt nicht.
create or replace function private.push_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from push_subscriptions p where p.endpoint = new.endpoint) then return new; end if;
  if private.rate_take('push', private.request_ip(), 50) is false
     or (select count(*) from push_subscriptions p where p.created_at > now() - interval '1 hour') >= 2000 then
    raise exception 'too many devices';
  end if;
  return new;
end $$;
revoke all on function private.push_limit() from public, anon, authenticated;
drop trigger if exists push_subscriptions_limit on push_subscriptions;
create trigger push_subscriptions_limit before insert on push_subscriptions
  for each row execute function private.push_limit();
create index if not exists push_subscriptions_created_idx on push_subscriptions (created_at);

-- Geräte, die an 5 verschiedenen Tagen nacheinander scheitern, werden gelöscht (lib/push-send.ts).
alter table push_subscriptions add column if not exists fail_days int not null default 0;
alter table push_subscriptions add column if not exists failed_on date;
create or replace function public.push_result(p_ok text[], p_failed text[]) returns void
language plpgsql security definer set search_path = public as $$
begin
  update push_subscriptions set fail_days = 0, failed_on = null where endpoint = any(p_ok) and fail_days > 0;
  update push_subscriptions set fail_days = fail_days + 1, failed_on = current_date
    where endpoint = any(p_failed) and failed_on is distinct from current_date;
  delete from push_subscriptions where endpoint = any(p_failed) and fail_days >= 5;
end $$;
revoke all on function public.push_result(text[], text[]) from public, anon, authenticated;
grant execute on function public.push_result(text[], text[]) to service_role;

-- 3. Vorlieben und Folgen -----------------------------------------------------------------
alter table profiles drop constraint if exists profiles_prefs_size;
alter table profiles add constraint profiles_prefs_size check (prefs is null or length(prefs::text) <= 4000);
alter table follows drop constraint if exists follows_target_fmt;
alter table follows add constraint follows_target_fmt check (target ~ '^(dj|org):[a-z0-9][a-z0-9-]{0,80}$');

create or replace function private.follow_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from follows f where f.user_id = new.user_id) >= 300 then
    raise exception 'too many follows';
  end if;
  return new;
end $$;
revoke all on function private.follow_limit() from public, anon, authenticated;
drop trigger if exists follows_limit on follows;
create trigger follows_limit before insert on follows
  for each row execute function private.follow_limit();

-- 4. Veranstalter-Profil ------------------------------------------------------------------
create or replace function public.organizer_update_profile(p_slug text, p_about_de text, p_about_en text, p_website text, p_instagram text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_slug not in (select private.my_organizers()) then raise exception 'not allowed'; end if;
  if length(coalesce(p_about_de, '')) > 1000 or length(coalesce(p_about_en, '')) > 1000 then raise exception 'too long'; end if;
  if coalesce(p_website, '') <> '' and (p_website !~ '^https?://' or length(p_website) > 300) then raise exception 'bad url'; end if;
  if coalesce(p_instagram, '') <> '' and p_instagram !~ '^[A-Za-z0-9._]{1,30}$' then raise exception 'bad instagram'; end if;
  update organizers set about_de = coalesce(p_about_de, ''), about_en = coalesce(p_about_en, ''),
    website = nullif(p_website, ''), instagram = nullif(p_instagram, '')
  where slug = p_slug;
end $$;
revoke all on function public.organizer_update_profile(text, text, text, text, text) from public, anon;
grant execute on function public.organizer_update_profile(text, text, text, text, text) to authenticated;

-- 5. Kommentare ---------------------------------------------------------------------------
drop policy if exists "write own comments" on event_comments;
create policy "write own comments" on event_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from events e where e.id = event_id and e.status = 'published')
  );

-- Wie 0017, dazu: Wer kein Admin ist, kann nicht als «Place to be …» schreiben
create or replace function private.comment_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  select name, instagram, is_admin into p from profiles where id = new.user_id;
  new.name := coalesce(nullif(btrim(p.name), ''), new.name);
  if new.name ~* 'place[^a-z0-9]*to[^a-z0-9]*be' and not coalesce(p.is_admin, false) then
    new.name := 'Gast';
  end if;
  new.instagram := p.instagram;
  return new;
end $$;
revoke all on function private.comment_profile() from public, anon, authenticated;

-- 6. Line-ups ------------------------------------------------------------------------------
drop policy if exists "read lineups" on event_artists;
create policy "read lineups" on event_artists for select
  using (exists (select 1 from events e where e.id = event_id and e.status = 'published'));
