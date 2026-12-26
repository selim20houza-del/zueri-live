# Technik und Live-Setup

## Aufbau
- `web/`: echte Web-App, Next.js 16 (App Router, `cacheComponents` aus), React 19, TypeScript. Anleitung in [web/README.md](../../web/README.md).
- Datenbank und Login: Supabase (Postgres, Row Level Security, Login per E-Mail-Link). Ohne Umgebungsvariablen läuft die App im Demo-Modus mit Beispieldaten.
- Karte: MapLibre GL v5 mit Kacheln von OpenFreeMap (gratis, ohne Schlüssel).
- Sprache: Deutsch/Englisch über das Cookie `lang`.
- Hot-Score: `web/src/lib/hot.ts`.
- `index.html`: älterer Prototyp als einzelne Seite (läuft als Claude-Artefakt «Place to be Prototyp»).

## Live
| Was | Wo |
| --- | --- |
| App | https://place-to-be-bay.vercel.app (Vercel-Projekt `place-to-be`, Hobby-Plan, deployt automatisch von `main`, Root Directory `web`) |
| Supabase | Projekt-Ref `ctvivoocverpazwwdwcs`, Region eu-west-1 (Irland), URL `https://ctvivoocverpazwwdwcs.supabase.co` |
| Supabase Auth | Site URL und Redirect URL müssen auf `https://place-to-be-bay.vercel.app` bzw. `/auth/callback` zeigen |
| Admin | Der Gründer ist Admin (`profiles.is_admin = true`). In den RLS-Regeln der Live-DB heisst die Funktion `private.is_admin()` |

Schlüssel: nur der Publishable Key wird in der App gebraucht (in Vercel eingetragen). Er steht **nicht** im Repository.

Tempo: Die Server-Funktionen laufen in Dublin (`"regions": ["dub1"]` in `web/vercel.json`), gleich neben der Datenbank in Irland. Die Events werden 60 Sek. zwischengespeichert (`unstable_cache`, Tag `events` in `web/src/lib/data.ts`); Admin-Aktionen leeren den Speicher sofort (`updateTag("events")`), Einträge der Such-Agenten erscheinen nach spätestens 1 Minute. Login wird mit `getClaims()` geprüft und pro Seitenaufruf nur einmal (React `cache`).

Tempo auf dem Handy (25. Dez. 2026): Startseite, Entdecken und Kalender bekommen nur die schlanke Version der Events (`EventCard`, `toCard()` in `data.ts`). Datums-Formatierer werden in `time.ts` nur einmal erstellt, darum dort immer die Hilfsfunktionen brauchen statt `new Intl.DateTimeFormat` pro Event. Die Karte startet erst, wenn man sie sieht. `loading.tsx` zeigt beim Antippen sofort einen Platzhalter.

## Datenbank-Migrationen (`web/supabase/migrations/`)
| Datei | Inhalt | Live? |
| --- | --- | --- |
| 0001_init.sql | Grundschema: Events, Orte, Künstler, Veranstalter, Profile, Merken, Folgen, Zusagen | ja (10. Dez., als `init_place_to_be`) |
| 0002_popup.sql | Kategorie `popup` | ja (in `init_place_to_be` enthalten) |
| 0003_security.sql | Sicherheits-Hinweise von Supabase behoben | ja (als `security_hardening`), seit 16. Dez. auch in `main` (PR 2) |
| 0004_hot_crowd_age.sql | `crowd`, `age_from`, `age_to`, `min_age`, `saves_count` | ja (15. Dez.) |
| 0005_label_pull.sql | `organizers.pull` (Label-Zugkraft 1–4) | ja |
| 0006_crowd_patterns.sql | `artists.pull`, `venues.capacity`, `events.crowd_actual`/`crowd_note`, View `crowd_patterns` | ja |
| 0007_cult_label.sql | Zugkraft 5 = Kult-Label, 4. Flamme | ja |
| 0008_tickets_marketing.sql | `ticket_status`, `buzz`, Tabelle `event_signals` | ja |
| 0009_daily_check.sql | `cancelled`, `change_note`, `checked_at` | ja |
| 0010_flyer.sql | `events.flyer_url`, `events.flyer_source`, `submissions.flyer_url` (nur https) | ja (16. Dez.) |
| 0011_push.sql | Push-Benachrichtigungen: `events.published_at`, Tabelle `push_subscriptions`, Funktionen `push_subscribe`, `push_unsubscribe`, `push_batch` | ja (17. Dez.) |
| 0012_office.sql | Digitales Büro: Tabelle `office_rounds` (Berichte der KI-Mitarbeiterinnen, nur Admins lesen) | ja (17. Dez.) |
| 0013_office_tasks.sql | Büro-«Korb»: Tabelle `office_tasks` (Aufgaben für den Gründer; Admins lesen und haken ab) | ja (17. Dez.) |
| 0014_flyer_storage.sql | Bildspeicher `flyers` (Supabase Storage, öffentlich lesbar, max. 3 MB, JPG/PNG/WebP) fürs Flyer-Hochladen | ja (19. Dez.) |

| 0015_social.sql | Freunde und Crews: `profiles.name`, `profiles.invite_code`, Tabellen `friendships`, `crews`, `crew_members`, `crew_plans`, `crew_votes`. RLS an, keine Regeln: Zugriff nur über Server Actions in `web/src/lib/social.ts` (Secret Key, prüfen Login und Mitgliedschaft) | noch nicht |
| 0016_office_marketing.sql | Büro: Mitarbeiterinnen `mila` und `zora` in `office_rounds`/`office_tasks` erlaubt | ja (20. Dez.) |

| 0017_gaeste.sql | Mapin-Ideen aus PR 22 (Erinnerung, Kommentare, Bewertungen, Instagram, Gäste-Fotos/-Videos) | ja (20. Dez.) |
| 0023_veranstalter_tipp.sql | Veranstalter-Konten (`organizer_accounts`, `submissions.user_id`/`organizer_slug`, `organizer_set_flyer`, `organizer_update_profile`), Wochen-Tipp (`push_subscriptions.tipp`, `push_tipp_set`, `push_tipp_targets`) | ja (21. Dez.) |

| 0024_artist_accounts.sql | Eigene Profile für DJs/Artists: `organizer_accounts.kind` (`organizer`/`artist`), `artist_slug`, `private.my_artists()`, `artist_update_profile` | nein, nach Merge einspielen |

| 0027_marketing_autopost.sql | Reels automatisch posten: Felder `ki_label`, `ig_*`, `auto_*` in `marketing_posts`, Tabelle `instagram_connection`, Schlüssel im Supabase Vault (`instagram_token_*`, nur Server) | ja (21. Dez.) |
| 0028_security_limits.sql | Sicherheits-Check 25. Dez.: Mengen- und Grössenlimits, ohne Login pro IP-Adresse als Hash (Einreichungen, Flyer, Push, Folgen, Vorlieben), Instagram-Prüfung beim Veranstalter-Profil, Kommentare nur bei veröffentlichten Events | nein (wartet auf Freigabe) |

Nächste Migration: `0029_…sql`. DDL auf der Live-DB nur nach OK des Gründers.

## Daten
- Echte Events haben IDs wie `real-<name>-<MMDD>`, Beispiel-Events `sample-…` (ausgeblendet, Status `rejected`).
- `events.organizer_slug` ist Pflicht: für neue Veranstalter zuerst eine Zeile in `organizers` anlegen.
- Vergangene Events blendet die App selbst aus (`ends_at >= now`). Abgesagte Events bleiben sichtbar, aber nur für Leute, die sie gemerkt oder zugesagt haben (durchgestrichen).

## Pull Requests
| PR | Titel | Stand |
| --- | --- | --- |
| 1 | Place to be: echte Web-App und neuer Name | gemergt 10. Dez. |
| 2 | Datenbank-Sicherheit: Hinweise von Supabase behoben (Migration 0003) | gemergt 16. Dez. |
| 3 | Hot-Ranking und Altersabfrage | gemergt 15. Dez. |
| 4 | Hot-Ranking beachtet Labels | gemergt 15. Dez. |
| 5 | Andrang-Muster: DJ-Zugkraft und Rückblick | gemergt 15. Dez. |
| 6 | 4. Hot-Flamme für Kult-Labels | gemergt 15. Dez. |
| 7 | Ticketverkauf und Marketing im Hot-Ranking | gemergt 15. Dez. |
| 8 | Täglicher Kurz-Check: abgesagt und geändert | gemergt 15. Dez. |
| 9 | Übergabe-Ordner für Claude Code | gemergt 16. Dez. |
| 10 | Flyer-Bilder bei Events (Migration 0010) | gemergt 16. Dez., live |
| 11 | Übergabe auf Stand 17. Dez. | gemergt 17. Dez. |
| 12 | Push-Benachrichtigungen und digitales Büro (Migrationen 0011, 0012) | gemergt 17. Dez., live |
| 13 | Büro: Korb mit Aufgaben für den Gründer (Migration 0013) | gemergt 17. Dez., live |
| 14 | Schneller: Server in Dublin, Zwischenspeicher, weniger Login-Abfragen | gemergt 17. Dez. |
| 15 | Admin-Anmeldung mit Passwort | gemergt 18. Dez. |
| 16 | Neue Startseite mit Kacheln; Running heisst Community Activities | gemergt 18. Dez. |
| 17 | Auftrag für Agenten «Community Activities» | gemergt 18. Dez. |

## Push-Benachrichtigungen
- Wer einem DJ oder Veranstalter folgt, wird gefragt, ob er Benachrichtigungen will (geht auch ohne Login). Ein- und Ausschalten auch im Menü.
- Einmal am Tag (Vercel Cron, 17:07 UTC = 18:07 Zürcher Winterzeit, `web/vercel.json`) ruft Vercel `/api/push/send` auf. Pro Gerät gibt es höchstens eine Nachricht: ein neues Event einzeln, mehrere zusammengefasst.
- «Neu» heisst: seit der letzten Nachricht veröffentlicht (`events.published_at`), noch nicht vorbei, nicht abgesagt.
- iPhone: nur wenn die App auf dem Home-Bildschirm ist (iOS 16.4+). Die App zeigt dafür einen Hinweis.
- Nötige Umgebungsvariablen in Vercel (nie ins Repository): `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`. Ohne sie bleibt die Funktion unsichtbar und es passiert nichts.

## Kalender, Veranstalter-Konto, Wochen-Tipp (Migration 0023)
- **Kalender-Ansicht** (`/kalender`, Link auf der Startseite): Monats-Kalender bis 3 Monate voraus, pro Tag die Anzahl Events (je mehr, desto heller), Filter nach Kategorie, Tag antippen zeigt die Liste. `/kalender?tag=YYYY-MM-DD` öffnet direkt einen Tag. Daten: `getEventsAhead()` (92 Tage) in `lib/data.ts`.
- **In Kalender speichern:** Auf der Event-Seite: `.ics`-Datei unter `/events/<id>/kalender` (iPhone, Mac, Outlook, mit Erinnerung 2 Std. vorher) oder Google-Kalender-Link. Braucht keine Datenbank.
- **Eigenes Profil für Clubs und DJs** (`/veranstalter`, Link im Profil «Eigenes Profil (Club oder DJ)»): Beim Antrag wählt man «Club / Label» oder «DJ / Artist» (Migration 0024). DJs pflegen nach der Freigabe Bio, Musikrichtungen, Herkunft, Instagram, SoundCloud und Spotify selbst und sehen ihre nächsten Auftritte. Clubs: Anmelden, Konto beantragen (Name, E-Mail, Nachweis wie Instagram). Admin verknüpft die Anfrage im Admin-Bereich mit einem bestehenden Veranstalter oder legt einen neuen an. Danach: «Neues Event eintragen» (`/submit?org=<slug>`, Veranstalter steht fest, Event wird weiterhin vom Admin geprüft), Flyer der eigenen Events direkt ändern, Profiltext und Links bearbeiten, Stand der eigenen Einreichungen sehen. Konto kann im Admin-Bereich entzogen werden.
- **Wochen-Tipp:** Donnerstag 16:33 UTC (17:33 Zürcher Winterzeit) ruft Vercel `/api/push/tipp` auf: die 5 Partys mit dem höchsten Hot-Score von Freitag bis Sonntag (`lib/tipp.ts`) an alle Geräte mit Benachrichtigungen, höchstens einmal pro Tag. Abschaltbar im Profil. Seite dazu: `/wochen-tipp`.

## Lokal starten
```bash
cd web
npm install
npm run dev   # http://localhost:3000, ohne .env.local im Demo-Modus
```
Für die echte Datenbank `web/.env.example` nach `web/.env.local` kopieren und URL + Publishable Key aus Supabase (Settings > API) eintragen.

## Digitales Büro (`/admin/buero`)
- Sieben KI-Mitarbeiterinnen (erfundene Figuren) mit festen Prüfregeln in `web/src/lib/office/`:
  - **Tatjana** (Empfang): offene Einreichungen vorprüfen (Datum, neuer Ort, Doppelte, fehlende Angaben), Alarm ab 48 Std. Wartezeit.
  - **Natascha** (Qualität & Redaktion): Events der nächsten 14 Tage: kein Line-up, falsche Zeiten, in 24 Std. ohne Tages-Check, ohne Flyer/Ticketlink/englischen Titel.
  - **Valentina** (Verkauf & Partner): Veranstalter ohne Konto mit vielen Events oder hoher Zugkraft als Partner-Kandidaten.
  - **Jasmina** (Community & Abos): Konten, Push-Abos, meistgefolgte DJs/Veranstalter, beliebte Events.
  - **Svetlana** (Technik & Support): Laufen die Such-Agenten (neue Events, Tages-Check, Tickets & Marketing)? Kategorien ohne Events in 7 Tagen? Push eingerichtet?
  - **Mila** (Marketing & Social Media, seit 20. Dez.): Top 5 fürs nächste Wochenende als Instagram-Karussell (Aufgabe im Korb, ab Mittwoch «zu tun»), Top-Events ohne Flyer, Labels mit Instagram für Co-Posts, neue Konten diese Woche gegenüber der Vorwoche.
  - **Zora** (Viral & Trends, seit 20. Dez.): Events der nächsten 10 Tage mit Viral-Potenzial (ausverkauft/wenige Tickets, gratis und voll, Kult-Label, Hype 4, Eröffnung mit Gratis-Aktion/Drop, viel Interesse in der App) mit Aufhänger für Reel oder Story; die zwei besten als Aufgabe im Korb; angesagte Musikrichtungen. Braucht die Felder vom Agenten «Tickets & Marketing».
- Runde: täglich 05:41 UTC (06:41 Zürcher Winterzeit) per Vercel Cron `/api/office/round`, oder Knopf «Runde jetzt starten». Berichte in `office_rounds`, älter als 30 Tage werden gelöscht.
- Braucht in Vercel `SUPABASE_SECRET_KEY` und `CRON_SECRET` (die gleichen wie für Push).
- **Korb** (`office_tasks`): Jede Runde legt Aufgaben für den Gründer hinein (Einreichung prüfen, Zeiten korrigieren, Line-up nachtragen, kurz prüfen ob ein Event stattfindet, Partner anfragen, Agenten/Tages-Check nachschauen, Kategorie ohne Events, Push-Schlüssel). Fester Schlüssel pro Aufgabe (`mitarbeiterin:art:id`), damit nichts doppelt kommt. Ist das Problem weg, hakt die Runde die Aufgabe von selbst ab (`done_by = 'auto'`); kommt es wieder, liegt sie wieder im Korb. Von Hand abgehakt (`'du'`) bleibt abgehakt, ausser bei Zustands-Aufgaben von Svetlana (kommen nach 1 bzw. 3 Tagen zurück, wenn das Problem noch besteht). Erledigte älter als 30 Tage werden gelöscht. Logik: `syncTasks` in `rounds.ts`.
- Kein Sprachmodell: Die Runden sind feste Regeln (gratis, zuverlässig). Texte mit Claude schreiben lassen wäre ein nächster Schritt (braucht API-Schlüssel, kostet pro Runde).

## Konten, Bestätigungs-Mail und Folgen (21. Dez., Migration 0026)
- `/login`: Anmelden mit E-Mail und Passwort, Tab «Konto erstellen» (`/login?neu=1`) mit Name, Benutzername, E-Mail, Passwort und freiwilligem Häkchen «News per E-Mail». Daneben weiter der Login-Link ohne Passwort und «Passwort vergessen» (`/passwort` setzt ein neues).
- Registrierung = `supabase.auth.signUp`: Supabase schickt die **Bestätigungs-Mail**. Name, Benutzername, Sprache und Häkchen gehen als `user_metadata` mit; der Trigger `private.handle_new_user` übernimmt sie geprüft ins Profil.
- E-Mail-Adressen bleiben bei Supabase Auth (`auth.users`), nicht kopiert. Übersicht und Adressen für News (nur bestätigt + Häkchen) unter `/admin/nutzer`.
- Links in Mails: `/auth/callback` (Standard-Vorlagen, Code-Flow, nur im selben Browser) und `/auth/confirm?token_hash=…&type=…` (eigene Vorlagen in `web/supabase/email/`, klappt in jedem Browser). Danach `/willkommen`.
- Folgen: Tabelle `user_follows` (nur über den Server, `src/lib/follow.ts`). Gegenseitig folgen = Freunde (`friendships`), dann sieht man die Zusagen. Entfolgen beendet die Freundschaft. Freundes-Einladung `/f/<code>` setzt beide Richtungen.
- Profilseite `/u/<benutzername>`, Suche und Listen Follower/Folge ich unter `/freunde`.
- **Wichtig:** Ohne eigenen SMTP-Server schickt Supabase Mails nur an Mitglieder des Supabase-Teams (sonst «Email address not authorized») und nur wenige pro Stunde. Für echte Nutzer muss unter Supabase → Authentication → Emails → SMTP ein eigener Absender eingetragen sein (z. B. hallo@placetobezh.ch über Infomaniak `mail.infomaniak.com`, Port 465, oder Resend).
- **Popup «Konto erstellen»** (23. Dez., `src/components/AccountPopup.tsx`): nur ohne Login und nur auf Event-Seiten (Start, Entdecken, Kalender, Wochen-Tipp, Event, DJ, Veranstalter), nach 5 ruhigen Sekunden und nie über einem anderen Dialog wie dem Onboarding. Weggeklickt bleibt es 7 Tage weg (`ze-account-pop` im localStorage).

## Reels und Karussells automatisch auf Instagram posten (21. Dez., Migration 0027)
- Vercel Schedule `instagram-reels` (`web/vercel.json`, alle 15 Minuten, Zürcher Zeit) ruft `/api/marketing/post` auf (`CRON_SECRET`). Nur die Live-App postet, Vorschau-Versionen nie.
- Gepostet wird höchstens ein Post pro Lauf, und nur mit: Kanal Instagram, Format Reel oder Karussell, `freigabe = 'ok'`, Status `fertig`, Bildtext, Uhrzeit und öffentlichem MP4-Link. Karussell: 2 bis 10 JPEG-Bilder als Link mit Bereich, z. B. `https://www.placetobezh.ch/marketing/silvester/{01-10}.jpg`. Die Freigabe wird direkt vor dem Veröffentlichen nochmals geprüft.
- Zeitfenster: bis 3 Stunden nach der geplanten Zeit. Danach bleibt der Post liegen, neues Datum setzen. Durch die Streuung bei Vercel (Hobby) kommt ein Reel bis etwa 30 Minuten nach der geplanten Zeit.
- Danach setzt die App Status `gepostet` und `posted_url`. Nach 3 Fehlversuchen stoppt sie; der Fehler steht im Marketing-Plan.
- Meta-App «Place to be Posting» (Konto hallo@placetobezh.ch), Anwendungsfall Instagram, «API setup with Unified login». Das verlangt ein Meta Business-Portfolio (gratis), aber keine Facebook-Seite. @placetobezh muss Creator oder Business sein. `ki_label` setzt das KI-Label (`is_ai_generated`).
- Schlüssel: im Marketing-Plan unter «Automatisch posten» einfügen. Die App nimmt nur @placetobezh an, speichert ihn im Supabase Vault. Schlüssel aus dem Business-Portfolio laufen nicht ab; ältere «IG…»-Schlüssel (60 Tage) verlängert die App jede Woche.
