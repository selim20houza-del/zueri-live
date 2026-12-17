-- Push-Benachrichtigungen: «Neues Event von jemandem, dem du folgst»
--
-- So funktioniert es:
-- 1. Wer Benachrichtigungen einschaltet, speichert über push_subscribe() die Push-Adresse des Geräts
--    und die Liste, wem gefolgt wird ('dj:<slug>' / 'org:<slug>'). Geht auch ohne Login.
-- 2. events.published_at hält fest, wann ein Event veröffentlicht wurde (auch wenn ein Agent es
--    direkt als 'published' einträgt oder der Admin es später freischaltet).
-- 3. Einmal am Tag holt die App über push_batch() pro Gerät die neuen passenden Events
--    und schickt eine einzige, zusammengefasste Benachrichtigung.

-- 1. Zeitpunkt der Veröffentlichung
alter table events add column if not exists published_at timestamptz;
update events set published_at = created_at where status = 'published' and published_at is null;

create or replace function private.set_published_at() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    new.published_at := now();
  end if;
  return new;
end $$;
revoke all on function private.set_published_at() from public, anon, authenticated;

drop trigger if exists events_published_at on events;
create trigger events_published_at before insert or update of status on events
  for each row execute function private.set_published_at();

create index if not exists events_published_at_idx on events (published_at);

-- 2. Geräte mit eingeschalteten Benachrichtigungen
create table if not exists push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and length(endpoint) < 1000),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  follows text[] not null default '{}',
  lang text not null default 'de' check (lang in ('de', 'en')),
  created_at timestamptz not null default now(),
  -- Bis hierhin wurde schon benachrichtigt
  checked_at timestamptz not null default now()
);
-- Keine Regeln: Lesen und Schreiben nur über die Funktionen unten bzw. den geheimen Server-Schlüssel.
alter table push_subscriptions enable row level security;

-- Einschalten oder Folgen-Liste aktualisieren. Die Push-Adresse ist geheim und zufällig,
-- sie dient gleichzeitig als Schlüssel: Nur das Gerät selbst kennt sie.
create or replace function public.push_subscribe(p_endpoint text, p_p256dh text, p_auth text, p_follows text[], p_lang text)
returns void language plpgsql security definer set search_path = public as $$
declare clean text[];
begin
  select coalesce(array_agg(distinct f), '{}') into clean
    from unnest(coalesce(p_follows, '{}')) f
    where f ~ '^(dj|org):[a-z0-9][a-z0-9-]{0,80}$';
  if array_length(clean, 1) > 300 then
    raise exception 'too many follows';
  end if;
  insert into push_subscriptions (endpoint, p256dh, auth, follows, lang)
    values (p_endpoint, p_p256dh, p_auth, clean, case when p_lang = 'en' then 'en' else 'de' end)
  on conflict (endpoint) do update
    set p256dh = excluded.p256dh, auth = excluded.auth, follows = excluded.follows, lang = excluded.lang;
end $$;
revoke all on function public.push_subscribe(text, text, text, text[], text) from public;
grant execute on function public.push_subscribe(text, text, text, text[], text) to anon, authenticated;

-- Ausschalten
create or replace function public.push_unsubscribe(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint;
$$;
revoke all on function public.push_unsubscribe(text) from public;
grant execute on function public.push_unsubscribe(text) to anon, authenticated;

-- 3. Was ist neu? Pro Gerät die kommenden, neu veröffentlichten Events von gefolgten DJs und Veranstaltern.
-- Setzt checked_at gleich mit, damit kein Event zweimal gemeldet wird. Nur für den Server (service_role).
create or replace function public.push_batch()
returns table (endpoint text, p256dh text, auth text, lang text, total int, events jsonb)
language sql security definer set search_path = public as $$
  with prev as (
    select p.endpoint, p.checked_at as since from push_subscriptions p
    where cardinality(p.follows) > 0
    for update
  ),
  subs as (
    update push_subscriptions s set checked_at = now()
    from prev where s.endpoint = prev.endpoint
    returning s.endpoint, s.p256dh, s.auth, s.lang, s.follows, prev.since
  ),
  hits as (
    select s.endpoint, e.id, e.title_de, e.title_en, e.starts_at, v.name as venue,
      coalesce(
        (select a.name from event_artists ea join artists a on a.slug = ea.artist_slug
          where ea.event_id = e.id and ('dj:' || ea.artist_slug) = any(s.follows)
          order by ea.position limit 1),
        case when ('org:' || e.organizer_slug) = any(s.follows) then o.name end
      ) as who
    from subs s
    join events e on e.status = 'published' and not coalesce(e.cancelled, false)
      and e.published_at > s.since and e.published_at <= now() and e.starts_at > now()
    join venues v on v.id = e.venue_id
    join organizers o on o.slug = e.organizer_slug
  )
  select s.endpoint, s.p256dh, s.auth, s.lang, count(*)::int,
    jsonb_agg(jsonb_build_object('id', h.id, 'title_de', h.title_de, 'title_en', h.title_en,
      'starts_at', h.starts_at, 'venue', h.venue, 'who', h.who) order by h.starts_at)
  from subs s join hits h on h.endpoint = s.endpoint and h.who is not null
  group by s.endpoint, s.p256dh, s.auth, s.lang;
$$;
revoke all on function public.push_batch() from public, anon, authenticated;
grant execute on function public.push_batch() to service_role;
