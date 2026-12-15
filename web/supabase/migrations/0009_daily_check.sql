-- Täglicher Kurz-Check (Agent prüft jeden Tag die Events von heute und morgen)
--   cancelled    Event abgesagt. Bleibt sichtbar (mit «Abgesagt»), damit es niemand verpasst, der es gemerkt hat.
--   change_note  kurzer Hinweis auf eine Änderung, z. B. «Neu ab 23:00» oder «Line-up geändert: …»
--   checked_at   wann der Agent das Event zuletzt an der Quelle geprüft hat
alter table events
  add column if not exists cancelled boolean not null default false,
  add column if not exists change_note text,
  add column if not exists checked_at timestamptz;
