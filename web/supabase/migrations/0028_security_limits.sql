-- Sicherheits-Check 25. Dez. 2026: Grenzen für alles, was man über die öffentliche API direkt speichern kann.
--
-- 1. Einreichungen: Mengenlimit (bisher unbegrenzt, auch ohne Login).
-- 2. Push-Anmeldungen: höchstens 300 neue Geräte pro Stunde.
-- 3. Profil-Vorlieben und Folgen-Liste: Grösse, Format und Anzahl begrenzt.
-- 4. Veranstalter-Profil: Instagram nur als gültiger Name (wie bei DJs), nicht als beliebiger Link.
-- 5. Kommentare nur bei veröffentlichten Events und nicht unter dem Namen der App.
-- 6. Line-ups nur bei veröffentlichten Events lesbar.

-- 1. Einreichungen ------------------------------------------------------------------------
create or replace function private.submission_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.created_at := now();
  if new.user_id is not null then
    if (select count(*) from submissions s where s.user_id = new.user_id and s.created_at > now() - interval '1 day') >= 20 then
      raise exception 'too many submissions';
    end if;
  elsif (select count(*) from submissions s where s.user_id is null and s.created_at > now() - interval '1 day') >= 100 then
    raise exception 'too many submissions';
  end if;
  return new;
end $$;
revoke all on function private.submission_limit() from public, anon, authenticated;
drop trigger if exists submissions_limit on submissions;
create trigger submissions_limit before insert on submissions
  for each row execute function private.submission_limit();
create index if not exists submissions_created_idx on submissions (created_at);

-- 2. Push-Anmeldungen ---------------------------------------------------------------------
-- Bereits angemeldete Geräte melden sich regelmässig neu (Folgen-Liste, Sprache); das zählt nicht.
create or replace function private.push_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from push_subscriptions p where p.endpoint = new.endpoint)
     and (select count(*) from push_subscriptions p where p.created_at > now() - interval '1 hour') >= 300 then
    raise exception 'too many devices';
  end if;
  return new;
end $$;
revoke all on function private.push_limit() from public, anon, authenticated;
drop trigger if exists push_subscriptions_limit on push_subscriptions;
create trigger push_subscriptions_limit before insert on push_subscriptions
  for each row execute function private.push_limit();
create index if not exists push_subscriptions_created_idx on push_subscriptions (created_at);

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
