-- Sicherheits-Check 21. Dez. 2026 (Strix): Einreichungen gehen ohne Login auch direkt über die
-- öffentliche Supabase-API in die Tabelle (Policy «anyone can submit»). Dabei wurden die Prüfungen
-- des Formulars (submit/actions.ts) umgangen: riesige Texte, beliebige Links, ungültiger Instagram-Name.
-- Neu prüft die Datenbank dieselben Regeln selbst. Am 21. Dez. gab es noch keine Einreichungen.

alter table submissions
  add constraint submissions_lengths check (
    length(contact_name) between 1 and 120 and length(contact_email) between 3 and 200
    and length(organizer_name) between 1 and 120 and length(title) between 1 and 140
    and length(description) <= 2000 and length(venue_name) between 1 and 140
    and length(venue_address) between 1 and 200 and length(price) <= 60 and length(lineup) <= 1000
  ),
  add constraint submissions_email check (contact_email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  add constraint submissions_times check (start_time ~ '^\d{2}:\d{2}$' and end_time ~ '^\d{2}:\d{2}$'),
  add constraint submissions_genres check (cardinality(genres) <= 20),
  add constraint submissions_ticket_url check (ticket_url is null or (length(ticket_url) <= 300 and ticket_url ~ '^https?://')),
  add constraint submissions_flyer_url check (flyer_url is null or (length(flyer_url) <= 500 and flyer_url ~ '^https://')),
  add constraint submissions_instagram check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$');
