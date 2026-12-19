# Place to be – Projektbeschreibung für Claude Code

## Worum es geht
Place to be (früher «Züri Live») ist eine App, die alle öffentlichen Events in der Stadt Zürich auf einer Karte zeigt: Partys, Konzerte, Running-Clubs, Neueröffnungen von Läden, Kultur sowie Märkte und Food. Zu jedem Event gibt es Zusatzinfos: DJs bzw. Line-up, Veranstalter, Eintritt, Alter, Musikrichtung, Ort und Route.

Ziele des Gründers:
- Cooles, dunkles Design mit Karte im Zentrum
- Sehr einfach zu bedienen, vor allem auf dem Handy
- Filter nach Tag, Kategorie und Musikrichtung (z. B. House, Afro, R&B, Hip-Hop)
- Events werden am Anfang selbst gesammelt und eingetragen, später auch von Veranstaltern selbst

## Zuerst lesen
Im Ordner `docs/uebergabe/` steht alles, was bis jetzt gemacht und entschieden wurde (Entscheidungen, Live-Setup, Migrationen, Such-Agenten, offene Punkte). Vor jeder grösseren Arbeit `docs/uebergabe/README.md` lesen.

## Sprache
Antworte und schreibe Texte in der App auf Deutsch (Schweizer Schreibweise: «ss» statt «ß»).

## Aktueller Stand
- Live: https://place-to-be-bay.vercel.app (deployt automatisch von `main`). Alle PRs bis Nr. 17 sind gemergt (Stand 19. Dez. 2026).
- Geplante Such-Agenten im claude.ai-Projekt füllen die Live-Datenbank (siehe `docs/uebergabe/agenten.md`, letzter Stand in `docs/uebergabe/verlauf.md`).
- Live seit 17./18. Dez.: Push-Benachrichtigungen, digitales Büro mit Korb (`/admin/buero`), Admin-Anmeldung mit Passwort (`/admin/login`), Startseite mit Kacheln.
- Nächste Schritte: mit 5–10 Freunden testen, Agenten «Community Activities» im claude.ai-Projekt einrichten (siehe `docs/uebergabe/offene-punkte.md`).
- `web/`: echte Web-App (Next.js 16, Supabase, MapLibre) mit Login, Merken, Folgen, «Ich gehe hin», Einreich-Formular für Veranstalter und Admin-Bereich. Startseite mit Kacheln, Liste und Karte unter `/entdecken`. Deutsch und Englisch. Kategorien: Party, Community Activities (früher Running, Schlüssel `run`), Neueröffnung, Pop-ups (Pop-up-Foodspots, -Stores, -Märkte), Konzert. Flyer-Bilder pro Event. Anleitung in `web/README.md`.
- `index.html`: Prototyp als einzelne Web-Seite (HTML, CSS, JavaScript, keine Abhängigkeiten).
  - Karte: echte Stadtgrenze und Seeufer (swisstopo-Daten über das npm-Paket `swiss-maps`), Limmat und Sihl von Hand vereinfacht. Zoom und Verschieben per Maus, Touch und Knöpfen.
  - `VENUES`: 50 geprüfte Orte mit Koordinaten (siehe `docs/orte.md`).
  - `EV`: erfundene Beispiel-Events. Sie werden nur gezeigt, solange keine echten Events gespeichert sind.
  - Eingabe-Tool («+ Event eintragen») mit den Tabs Neues Event, Eingetragen und Quellen.
- Speicherung: Der Prototyp läuft als Claude-Artefakt und speichert Events in dessen Datenbank (`window.claude.use('db')`, Collection `events`, Dokument `meta/checks`). Ausserhalb von Claude gibt es diese Datenbank nicht. Für eine echte App braucht es ein eigenes Backend (z. B. Supabase oder Firebase).

## Datenmodell eines Events (alter Prototyp `index.html`)
Die echte App nutzt das Schema in `web/supabase/migrations/` (siehe `docs/uebergabe/technik.md`).
`title, cat (party|konzert|sport|opening|kultur|markt), g (Musikrichtungen), date (YYYY-MM-DD), s (Beginn HH:MM), e (Ende), venueId, venue, addr, lat, lon, lineup, org, price, age, link, info, src (wo gefunden, intern), updated`

## Nächste Schritte (Ideen, ursprüngliche Liste)
Punkte 1, 3 und 4 sind in `web/` umgesetzt. Aktuelle offene Punkte: `docs/uebergabe/offene-punkte.md`.

1. Eigenes Backend mit Login, damit nur berechtigte Personen Events eintragen können
2. Mobile App für iPhone und Android (z. B. React Native / Expo), Design vom Prototyp übernehmen
3. Echte Kartendarstellung (z. B. MapLibre mit OpenStreetMap- oder swisstopo-Karten)
4. Formular für Veranstalter mit Freigabe durch das Team
5. Später: Events automatisch aus Quellen sammeln, Freigabe vor Veröffentlichung

## Arbeitsweise
- Vor grossen Änderungen am Design oder an den Kategorien beim Gründer nachfragen.
- Alles muss auf einem 390 px breiten Handy-Bildschirm gut funktionieren.
- Keine erfundenen Events als echt ausgeben. Beispieldaten immer als solche kennzeichnen.
