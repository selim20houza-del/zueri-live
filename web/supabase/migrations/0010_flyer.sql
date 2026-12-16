-- Flyer-Bilder bei Events
--   flyer_url     Link auf das offizielle Flyer-Bild (https). Wird direkt von der Quelle geladen, nicht kopiert.
--   flyer_source  Seite, auf der der Flyer veröffentlicht ist (Veranstalter, Club, Ticketseite). Wird als Quelle angezeigt.
-- Veranstalter können beim Einreichen einen Flyer-Link mitschicken (submissions.flyer_url).
alter table events
  add column if not exists flyer_url text,
  add column if not exists flyer_source text;

alter table submissions
  add column if not exists flyer_url text;

-- Nur https-Links zulassen (keine data:-Bilder, kein http)
do $$ begin
  alter table events add constraint events_flyer_url_https check (flyer_url is null or flyer_url ~ '^https://');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table events add constraint events_flyer_source_https check (flyer_source is null or flyer_source ~ '^https?://');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table submissions add constraint submissions_flyer_url_https check (flyer_url is null or flyer_url ~ '^https://');
exception when duplicate_object then null; end $$;
