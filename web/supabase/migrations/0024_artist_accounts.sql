-- Eigene Profile für DJs und Artists (Wunsch des Gründers, 21. Dez. 2026):
-- Wie beim Veranstalter-Konto (0023) beantragt man ein Konto, der Admin gibt es frei und verknüpft es
-- mit einem bestehenden DJ-Profil oder legt ein neues an. Erst danach erscheint das Profil in der App.
-- Danach ändert der DJ Bio, Musikrichtungen, Herkunft und Links selbst (nicht Name und Zugkraft).

alter table organizer_accounts add column if not exists kind text not null default 'organizer';
alter table organizer_accounts drop constraint if exists organizer_accounts_kind;
alter table organizer_accounts add constraint organizer_accounts_kind check (kind in ('organizer', 'artist'));
alter table organizer_accounts add column if not exists artist_slug text references artists (slug) on delete cascade on update cascade;
create unique index if not exists organizer_accounts_user_artist on organizer_accounts (user_id, artist_slug) where artist_slug is not null;

-- Beim Antrag setzt niemand selbst einen Veranstalter oder DJ
drop policy if exists "request account" on organizer_accounts;
create policy "request account" on organizer_accounts for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending' and organizer_slug is null and artist_slug is null and reviewed_at is null);

-- Für welche DJ-Profile darf die eingeloggte Person ändern?
create or replace function private.my_artists() returns setof text
language sql stable security definer set search_path = public as $$
  select artist_slug from organizer_accounts
  where user_id = auth.uid() and status = 'approved' and kind = 'artist' and artist_slug is not null;
$$;
revoke all on function private.my_artists() from public, anon;
grant execute on function private.my_artists() to authenticated;

-- DJ ändert das eigene Profil
create or replace function public.artist_update_profile(p_slug text, p_bio_de text, p_bio_en text, p_genres text[], p_origin text,
  p_instagram text, p_soundcloud text, p_spotify text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_slug not in (select private.my_artists()) then raise exception 'not allowed'; end if;
  if length(coalesce(p_bio_de, '')) > 1000 or length(coalesce(p_bio_en, '')) > 1000 or length(coalesce(p_origin, '')) > 60 then raise exception 'too long'; end if;
  if cardinality(coalesce(p_genres, '{}')) > 8 or exists (select 1 from unnest(coalesce(p_genres, '{}')) g where length(g) > 30) then raise exception 'bad genres'; end if;
  if coalesce(p_instagram, '') <> '' and p_instagram !~ '^[A-Za-z0-9._]{1,30}$' then raise exception 'bad instagram'; end if;
  if coalesce(p_soundcloud, '') <> '' and (p_soundcloud !~ '^https://(www\.|on\.|m\.)?soundcloud\.com/' or length(p_soundcloud) > 300) then raise exception 'bad url'; end if;
  if coalesce(p_spotify, '') <> '' and (p_spotify !~ '^https://open\.spotify\.com/' or length(p_spotify) > 300) then raise exception 'bad url'; end if;
  update artists set bio_de = coalesce(p_bio_de, ''), bio_en = coalesce(p_bio_en, ''), genres = coalesce(p_genres, '{}'),
    origin = nullif(p_origin, ''), instagram = nullif(p_instagram, ''), soundcloud = nullif(p_soundcloud, ''), spotify = nullif(p_spotify, '')
  where slug = p_slug;
end $$;
revoke all on function public.artist_update_profile(text, text, text, text[], text, text, text, text) from public, anon;
grant execute on function public.artist_update_profile(text, text, text, text[], text, text, text, text) to authenticated;
