-- Neue Funktionen (19. Dez. 2026):
-- 1. Gäste-Fotos: Wer ein Event besucht hat, lädt Fotos hoch. Sichtbar erst nach Freigabe durch einen Admin.
-- 2. Veranstalter-Konto: Clubs und Labels beantragen ein Konto. Nach Freigabe tragen sie eigene Events ein
--    (die weiterhin vom Admin geprüft werden), ändern Flyer und Profiltext ihrer eigenen Events.
-- 3. Wochen-Tipp: Am Donnerstag eine Push-Nachricht mit den 5 heissesten Partys fürs Wochenende.
-- («In Kalender speichern» braucht keine Datenbank.)

-- 1. Gäste-Fotos ------------------------------------------------------------------------

-- Bildspeicher. Hochladen nur über den Server der App (geheimer Schlüssel, prüft Login, Grösse, Bildtyp
-- und ob das Event schon begonnen hat). Die Dateinamen sind zufällig; in der App gezeigt werden nur freigegebene.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('guest-photos', 'guest-photos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists event_photos (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references events on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  -- Pfad im Bildspeicher guest-photos
  path text not null unique check (path ~ '^[a-z0-9/._-]{1,200}$'),
  name text check (name is null or length(btrim(name)) between 1 and 40),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists event_photos_event_idx on event_photos (event_id, status, created_at);
create index if not exists event_photos_pending_idx on event_photos (created_at) where status = 'pending';
alter table event_photos enable row level security;

-- Alle sehen freigegebene Fotos, man selbst sieht auch die eigenen wartenden, Admins alles.
-- Einfügen nur über den Server (keine insert-Regel).
drop policy if exists "read photos" on event_photos;
create policy "read photos" on event_photos for select
  using (status = 'approved' or user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "delete own photos" on event_photos;
create policy "delete own photos" on event_photos for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "admin photos" on event_photos;
create policy "admin photos" on event_photos for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- 2. Veranstalter-Konto -----------------------------------------------------------------

create table if not exists organizer_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  -- Vom Admin bei der Freigabe gesetzt (bestehender oder neu angelegter Veranstalter)
  organizer_slug text references organizers (slug) on delete cascade on update cascade,
  org_name text not null check (length(btrim(org_name)) between 1 and 120),
  contact_name text not null check (length(btrim(contact_name)) between 1 and 120),
  contact_email text not null check (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(contact_email) <= 200),
  -- Nachweis: Instagram, Webseite o. Ä.
  proof text not null default '' check (length(proof) <= 300),
  message text not null default '' check (length(message) <= 1000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
-- Pro Person höchstens eine offene Anfrage, und jeder Veranstalter nur einmal pro Person
create unique index if not exists organizer_accounts_one_pending on organizer_accounts (user_id) where status = 'pending';
create unique index if not exists organizer_accounts_user_org on organizer_accounts (user_id, organizer_slug) where organizer_slug is not null;
alter table organizer_accounts enable row level security;

drop policy if exists "own accounts" on organizer_accounts;
create policy "own accounts" on organizer_accounts for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
drop policy if exists "request account" on organizer_accounts;
create policy "request account" on organizer_accounts for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and organizer_slug is null and reviewed_at is null);
drop policy if exists "admin accounts" on organizer_accounts;
create policy "admin accounts" on organizer_accounts for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- Für welche Veranstalter darf die eingeloggte Person eintragen?
create or replace function private.my_organizers() returns setof text
language sql stable security definer set search_path = public as $$
  select organizer_slug from organizer_accounts
  where user_id = auth.uid() and status = 'approved' and organizer_slug is not null;
$$;
-- Auch anon braucht das Recht: die Regel für Einreichungen ruft die Funktion auf (liefert dann nichts)
revoke all on function private.my_organizers() from public;
grant execute on function private.my_organizers() to anon, authenticated;

-- Einreichungen wissen jetzt, von wem und für welchen Veranstalter (bei Veranstalter-Konten)
alter table submissions add column if not exists user_id uuid references auth.users on delete set null;
alter table submissions add column if not exists organizer_slug text references organizers (slug) on delete set null on update cascade;
create index if not exists submissions_user_idx on submissions (user_id) where user_id is not null;

drop policy if exists "anyone can submit" on submissions;
create policy "anyone can submit" on submissions for insert
  with check (
    status = 'pending' and event_id is null
    and (user_id is null or user_id = (select auth.uid()))
    and (organizer_slug is null or organizer_slug in (select private.my_organizers()))
  );
drop policy if exists "read own submissions" on submissions;
create policy "read own submissions" on submissions for select to authenticated
  using (user_id = (select auth.uid()));

-- Veranstalter ändern den Flyer ihrer eigenen Events (nur https-Links)
create or replace function public.organizer_set_flyer(p_event text, p_url text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_url is not null and p_url <> '' and (p_url !~ '^https://' or length(p_url) > 500) then
    raise exception 'bad url';
  end if;
  update events set flyer_url = nullif(p_url, ''), flyer_source = null
  where id = p_event and organizer_slug in (select private.my_organizers());
  if not found then raise exception 'not allowed'; end if;
end $$;
revoke all on function public.organizer_set_flyer(text, text) from public, anon;
grant execute on function public.organizer_set_flyer(text, text) to authenticated;

-- Veranstalter ändern ihren eigenen Profiltext und ihre Links (nicht Name und Zugkraft)
create or replace function public.organizer_update_profile(p_slug text, p_about_de text, p_about_en text, p_website text, p_instagram text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_slug not in (select private.my_organizers()) then raise exception 'not allowed'; end if;
  if length(coalesce(p_about_de, '')) > 1000 or length(coalesce(p_about_en, '')) > 1000 then raise exception 'too long'; end if;
  if coalesce(p_website, '') <> '' and (p_website !~ '^https?://' or length(p_website) > 300) then raise exception 'bad url'; end if;
  if length(coalesce(p_instagram, '')) > 120 then raise exception 'too long'; end if;
  update organizers set about_de = coalesce(p_about_de, ''), about_en = coalesce(p_about_en, ''),
    website = nullif(p_website, ''), instagram = nullif(p_instagram, '')
  where slug = p_slug;
end $$;
revoke all on function public.organizer_update_profile(text, text, text, text, text) from public, anon;
grant execute on function public.organizer_update_profile(text, text, text, text, text) to authenticated;

-- 3. Wochen-Tipp ------------------------------------------------------------------------

-- Wer Benachrichtigungen an hat, bekommt den Wochen-Tipp (abschaltbar im Profil)
alter table push_subscriptions add column if not exists tipp boolean not null default true;
alter table push_subscriptions add column if not exists tipp_sent_on date;

create or replace function public.push_tipp_set(p_endpoint text, p_on boolean)
returns void language sql security definer set search_path = public as $$
  update push_subscriptions set tipp = coalesce(p_on, true) where endpoint = p_endpoint;
$$;
revoke all on function public.push_tipp_set(text, boolean) from public;
grant execute on function public.push_tipp_set(text, boolean) to anon, authenticated;

-- Geräte für den Wochen-Tipp, höchstens einmal pro Tag (setzt tipp_sent_on gleich mit). Nur für den Server.
create or replace function public.push_tipp_targets()
returns table (endpoint text, p256dh text, auth text, lang text)
language sql security definer set search_path = public as $$
  update push_subscriptions s set tipp_sent_on = (now() at time zone 'Europe/Zurich')::date
  where s.tipp and s.tipp_sent_on is distinct from (now() at time zone 'Europe/Zurich')::date
  returning s.endpoint, s.p256dh, s.auth, s.lang;
$$;
revoke all on function public.push_tipp_targets() from public, anon, authenticated;
grant execute on function public.push_tipp_targets() to service_role;
