-- Weitere Ideen vom Konkurrenten «Mapin» (19./20. Dez. 2026), ergänzt die Freunde und Crews aus 0015:
-- 1. Erinnerung am Event-Tag: Push am Morgen für gemerkte Events und «Ich gehe hin».
-- 2. Kommentare unter einem Event (nur mit Login, Admin kann löschen).
-- 3. Bewertungen «Wie war's?» (1 bis 5 Sterne), erst nachdem das Event begonnen hat.
-- 4. Instagram im Profil (wird bei Kommentaren, Freunden und Gäste-Fotos gezeigt).
-- 5. Fotos und Videos von Gästen, sichtbar erst nach Freigabe im Admin-Bereich.

-- 1. Erinnerungen -------------------------------------------------------------------------

-- Merkliste und Zusagen des Geräts (Event-IDs) und an welchem Tag zuletzt erinnert wurde
alter table push_subscriptions add column if not exists remind text[] not null default '{}';
alter table push_subscriptions add column if not exists reminded_on date;

-- Das Gerät meldet seine Merkliste. Die Push-Adresse ist geheim und dient als Schlüssel (wie bei push_subscribe).
create or replace function public.push_remind(p_endpoint text, p_events text[])
returns void language plpgsql security definer set search_path = public as $$
declare clean text[];
begin
  select coalesce(array_agg(distinct x), '{}') into clean
    from unnest(coalesce(p_events, '{}')) x
    where x ~ '^[A-Za-z0-9_-]{1,100}$';
  if array_length(clean, 1) > 300 then
    raise exception 'too many events';
  end if;
  update push_subscriptions set remind = clean where endpoint = p_endpoint;
end $$;
revoke all on function public.push_remind(text, text[]) from public;
grant execute on function public.push_remind(text, text[]) to anon, authenticated;

-- Pro Gerät die heutigen (Zürcher Zeit), noch nicht begonnenen Events aus der Merkliste.
-- Höchstens eine Erinnerung pro Gerät und Tag. Nur für den Server (service_role).
create or replace function public.push_today()
returns table (endpoint text, p256dh text, auth text, lang text, total int, events jsonb)
language sql security definer set search_path = public as $$
  with today as (select (now() at time zone 'Europe/Zurich')::date as d),
  hits as (
    select p.endpoint, e.id, e.title_de, e.title_en, e.starts_at, v.name as venue
    from push_subscriptions p
    cross join today
    join events e on e.id = any(p.remind)
      and e.status = 'published' and not coalesce(e.cancelled, false)
      and e.starts_at > now()
      and (e.starts_at at time zone 'Europe/Zurich')::date = today.d
    join venues v on v.id = e.venue_id
    where cardinality(p.remind) > 0 and p.reminded_on is distinct from today.d
  ),
  done as (
    update push_subscriptions s set reminded_on = (select d from today)
    where s.endpoint in (select h.endpoint from hits h)
    returning s.endpoint, s.p256dh, s.auth, s.lang
  )
  select d.endpoint, d.p256dh, d.auth, d.lang, count(*)::int,
    jsonb_agg(jsonb_build_object('id', h.id, 'title_de', h.title_de, 'title_en', h.title_en,
      'starts_at', h.starts_at, 'venue', h.venue, 'who', '') order by h.starts_at)
  from done d join hits h on h.endpoint = d.endpoint
  group by d.endpoint, d.p256dh, d.auth, d.lang;
$$;
revoke all on function public.push_today() from public, anon, authenticated;
grant execute on function public.push_today() to service_role;

-- 2. Kommentare ---------------------------------------------------------------------------

create table if not exists event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references events on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 40),
  body text not null check (length(btrim(body)) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists event_comments_event_idx on event_comments (event_id, created_at);
alter table event_comments enable row level security;

drop policy if exists "read comments" on event_comments;
create policy "read comments" on event_comments for select using (true);
drop policy if exists "write own comments" on event_comments;
create policy "write own comments" on event_comments for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "delete own comments" on event_comments;
create policy "delete own comments" on event_comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Gegen Spam: höchstens 5 Kommentare in 10 Minuten pro Person
create or replace function private.comment_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from event_comments c
      where c.user_id = new.user_id and c.created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'too many comments';
  end if;
  new.created_at := now();
  return new;
end $$;
revoke all on function private.comment_limit() from public, anon, authenticated;
drop trigger if exists event_comments_limit on event_comments;
create trigger event_comments_limit before insert on event_comments
  for each row execute function private.comment_limit();

-- 3. Bewertungen --------------------------------------------------------------------------

create table if not exists event_ratings (
  event_id text not null references events on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);
alter table event_ratings enable row level security;

-- Jede Person sieht und ändert nur die eigene Bewertung; Durchschnitt über die Funktionen unten.
-- Bewerten geht erst, wenn das Event begonnen hat.
drop policy if exists "own ratings" on event_ratings;
create policy "own ratings" on event_ratings for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from events e where e.id = event_id and e.status = 'published' and e.starts_at <= now())
  );

-- Durchschnitt pro Event (öffentlich, ohne einzelne Personen zu zeigen)
create or replace function public.event_rating(p_event text)
returns table (avg numeric, n int)
language sql stable security definer set search_path = public as $$
  select round(avg(stars)::numeric, 1), count(*)::int from event_ratings where event_id = p_event;
$$;
revoke all on function public.event_rating(text) from public;
grant execute on function public.event_rating(text) to anon, authenticated;

-- Durchschnitt über alle Events eines Veranstalters
create or replace function public.organizer_rating(p_slug text)
returns table (avg numeric, n int)
language sql stable security definer set search_path = public as $$
  select round(avg(r.stars)::numeric, 1), count(*)::int
  from event_ratings r join events e on e.id = r.event_id
  where e.organizer_slug = p_slug;
$$;
revoke all on function public.organizer_rating(text) from public;
grant execute on function public.organizer_rating(text) to anon, authenticated;

-- 4. Instagram ------------------------------------------------------------------------------

alter table profiles add column if not exists instagram text;
alter table profiles drop constraint if exists profiles_instagram_fmt;
alter table profiles add constraint profiles_instagram_fmt check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$');

-- Kommentare: Name und Instagram aus dem Profil übernehmen (falls vorhanden)
alter table event_comments add column if not exists instagram text;
create or replace function private.comment_profile() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  select name, instagram into p from profiles where id = new.user_id;
  new.name := coalesce(nullif(btrim(p.name), ''), new.name);
  new.instagram := p.instagram;
  return new;
end $$;
revoke all on function private.comment_profile() from public, anon, authenticated;
drop trigger if exists event_comments_profile on event_comments;
create trigger event_comments_profile before insert on event_comments
  for each row execute function private.comment_profile();

-- 5. Fotos und Videos von Gästen -------------------------------------------------------------
-- Hochladen läuft über den Server (prüft Login, Zeitfenster und Menge) mit einem signierten
-- Upload-Link direkt in den Speicher «gaeste». Öffentlich sichtbar ist nur, was freigegeben ist.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gaeste', 'gaeste', true, 52428800,
  array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime', 'video/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create table if not exists event_media (
  id uuid primary key default gen_random_uuid(),
  event_id text not null references events on delete cascade,
  user_id uuid references auth.users on delete set null,
  kind text not null check (kind in ('photo', 'video')),
  path text not null unique,
  url text not null,
  credit_name text,
  credit_instagram text,
  uploaded boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
create index if not exists event_media_event_idx on event_media (event_id, status);
alter table event_media enable row level security;
drop policy if exists "read approved media" on event_media;
create policy "read approved media" on event_media for select using (status = 'approved');
