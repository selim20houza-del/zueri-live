-- Andrang-Muster: wer und was macht einen Abend voll?
--   artists.pull        Zugkraft eines DJs / Acts, gleiche Skala wie organizers.pull:
--                       1 klein, 2 normal, 3 zieht gut, 4 sicher voll
--   venues.capacity     ungefähre Kapazität (Personen), hilft beim Einschätzen
--   events.crowd_actual wie voll es WIRKLICH war (1 bis 4), nach dem Event nachgetragen
--                       (ausverkauft-Meldung, Fotos/Posts des Lokals, Rückmeldung, Admin)
--   events.crowd_note   kurz woher crowd_actual stammt, z. B. «ausverkauft laut Instagram»
alter table artists
  add column if not exists pull smallint check (pull between 1 and 4);
alter table venues
  add column if not exists capacity int check (capacity > 0);
alter table events
  add column if not exists crowd_actual smallint check (crowd_actual between 1 and 4),
  add column if not exists crowd_note text;

-- Muster aus vergangenen Events: pro DJ, Label und Lokal
-- avg_crowd nimmt den echten Andrang, sonst die Einschätzung.
-- suggested_pull ist ein Vorschlag (ab 2 Events mit echtem Andrang); gesetzt wird pull von Hand
-- oder vom wöchentlichen Rückblick, nie automatisch.
create or replace view crowd_patterns with (security_invoker = true) as
with past as (
  select e.id, e.organizer_slug, e.venue_id, e.crowd_actual,
         coalesce(e.crowd_actual, e.crowd) as crowd_any,
         coalesce(g.going, 0) + e.saves_count as interest
  from events e
  left join event_going g on g.event_id = e.id
  where e.status = 'published' and e.ends_at < now() and e.id not like 'sample-%'
),
keyed as (
  select 'artist'::text as kind, ea.artist_slug as key, p.* from past p join event_artists ea on ea.event_id = p.id
  union all
  select 'organizer', p.organizer_slug, p.* from past p where p.organizer_slug is not null
  union all
  select 'venue', p.venue_id::text, p.* from past p
)
select k.kind, k.key,
       coalesce(a.name, o.name, v.name) as name,
       coalesce(a.pull, o.pull) as pull,
       count(*)::int as events,
       count(k.crowd_actual)::int as events_measured,
       round(avg(k.crowd_any), 1) as avg_crowd,
       round(avg(k.crowd_actual), 1) as avg_crowd_actual,
       count(*) filter (where k.crowd_actual >= 3)::int as packed_nights,
       round(avg(k.interest), 1) as avg_interest,
       case when count(k.crowd_actual) >= 2 then round(avg(k.crowd_actual))::int end as suggested_pull
from keyed k
left join artists a on k.kind = 'artist' and a.slug = k.key
left join organizers o on k.kind = 'organizer' and o.slug = k.key
left join venues v on k.kind = 'venue' and v.id::text = k.key
group by k.kind, k.key, a.name, o.name, v.name, a.pull, o.pull;

grant select on crowd_patterns to anon, authenticated;
