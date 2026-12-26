# Verlauf seit der ersten Übergabe

Kurze Chronik, damit eine neue Sitzung weiss, was zuletzt passiert ist. Details zu Regeln in [agenten.md](agenten.md).

## 16. Dezember
- **PR 2** (Datenbank-Sicherheit, Migration 0003) gemergt. Die Live-DB hatte die Änderungen schon.
- **PR 10** (Flyer-Bilder) gemergt und live: `events.flyer_url`, `events.flyer_source`, `submissions.flyer_url`. Die App zeigt den Flyer oben im Event und «Flyer: <Seite>» als Quelle.
- Such-Agenten «Partys & Konzerte» und «Läufe, Pop-ups & Neueröffnungen» durch neue Versionen ersetzt: Sie speichern jetzt offizielle Flyer.
- Mittwochs-Agent sucht Eröffnungen neu auf **meetz.ch** und **Ron Orp** (erster Lauf 23. Dez.). Eröffnungen ohne Party kommen in den Bericht unter «Kürzlich eröffnet», nicht in die App.
- Kult-Entscheid: keiner der 5 Kandidaten wird Kult (Rakete bleibt 4).

## 17. Dezember
- **Labels & DJs:** 18 Partys bis 26. Dez. eingetragen (z. B. PAUZA × Drift im Hive, Student.ZH im Kaufleuten), 7 Line-ups ergänzt. Zugkraft 3 gesetzt für Student.ZH, Marcel Dettmann und Adam Ten. Keine neuen Kult-Kandidaten.
- **Tages-Check:** 16 Events geprüft.
  - Harvey Rushmore & the Octopus (Bogen F, Fr): ausverkauft.
  - Mad Katz (Hive, Fr): endet erst um 09:00.
  - Marisa Joyce zu «restless» (Kauz, Fr) ergänzt.
  - PURA (Exil), Claudia Masika (Moods), ARCHIVE 404 (Supermarket): Zeiten fehlen noch.

## 17. Dezember (App)
- **Push-Benachrichtigungen** (PR 12) live: neues Event von gefolgten DJs/Labels, täglich 18:07. Vercel-Variablen eingetragen.
- **Digitales Büro** `/admin/buero` (PR 12, 13): fünf KI-Mitarbeiterinnen (Tatjana, Natascha, Valentina, Jasmina, Svetlana) machen jeden Morgen eine Runde und legen Aufgaben in den **Korb**.
- **Tempo** (PR 14): Server neben der Datenbank (Dublin), Events 60 Sek. zwischengespeichert.

## 18. Dezember (App)
- **Admin-Anmeldung mit Passwort** (PR 15): Link «Admin-Anmeldung» ganz unten auf der Startseite, Passwort im Admin-Bereich unter «Passwort fürs Handy» gesetzt.
- **Neue Startseite mit Kacheln** (PR 16): Heute Nacht, Hot, Party, Community Activities, Neueröffnung, Pop-ups, Konzert. Liste und Karte unter `/entdecken`.
- Kategorie **«Running» heisst «Community Activities»** (Schlüssel `run` bleibt). Auftrag für einen neuen Dienstags-Agenten in [agent-community.md](agent-community.md) (PR 17), vom Gründer noch einzurichten.

## 20. Dezember (App)
- **Büro:** zwei neue KI-Mitarbeiterinnen, **Mila** (Marketing & Social Media: Wochen-Post, Flyer, Co-Posts, Wachstum) und **Zora** (Viral & Trends: Events mit Viral-Potenzial samt Aufhänger, angesagte Musikrichtungen). Migration 0016 live.

## 25. Dezember (App)
- **Design aufgeräumt** (Wunsch des Gründers: besser und einfacher, Mapin als Vergleich). Der Glas-Look bleibt.
  - Startseite: zuerst grosse Flyer von heute, dann sechs kleine Kacheln, dann das Wochenende.
  - Entdecken: oben nur noch Suche, Tag und Kategorie. Hot-Sortierung, Musikrichtung und Gratis im Filter-Blatt (Knopf neben der Suche).
  - Eine Event-Karte für alle Listen (`EventRow.tsx`): Flyer links, ohne Flyer eine Fläche in der Kategorie-Farbe.
  - Event-Seite: feste Leiste unten mit Merken, «Ich gehe hin» und Tickets statt der Hauptleiste. Hot-Ranking zum Aufklappen.
  - Zurück von einem Event führt an die gleiche Stelle der Liste mit den gleichen Filtern.
  - Sprache wechseln: im Menü oder im Profil.

- **Nachbesserung:** kleinere Flyer in Listen direkt von der Quelle (`flyer-small.ts`, keine Kopien), Quer-Flyer auf der Startseite breiter sichtbar, lange Line-ups gekürzt, Profile von Clubs und DJs mit den gleichen Event-Karten. Danach Englisch und die eingeloggte Ansicht mit Testdaten geprüft: fehlende Übersetzungen ergänzt, eigene Angaben auf der Freunde-Seite zugeklappt, Profile von Leuten mit den gleichen Event-Karten.

## Nächste geplante Läufe (Zürcher Zeit)
- Täglich 14:43 Tages-Check
- Mo 21. Dez. 05:29 Andrang-Rückblick, 05:59 Partys & Konzerte
- Mi 23. Dez. 05:47 Läufe, Pop-ups & Neueröffnungen (erstmals mit meetz.ch / Ron Orp), 16:37 Tickets & Marketing
- Do 24. Dez. 05:43 Labels & DJs

## 26. Dez.: Webseite über Nacht
- Teilen und Google: Vorschaubild für jede Seite (`public/og.jpg`), für Events ohne Flyer automatisch (`/events/<id>/bild`), `sitemap.xml`, `robots.txt`, Event-Angaben nach schema.org (`lib/event-ld.ts`).
- Fehlerseiten im App-Design (`not-found.tsx`, `error.tsx`, `global-error.tsx`).
- Event-Seite: Hinweis «Vorbei», «Auch interessant» (`lib/related.ts`). Suche ohne Rücksicht auf Umlaute, Akzente und Bindestriche, mehrere Wörter möglich (`lib/search.ts`); bei null Treffern Angebot, ausserhalb der Filter zu suchen.
- Admin: Kacheln, Sprungmarken, Suche in langen Listen, Rückfrage vor «Offline nehmen», «Entziehen» und «Ablehnen», Koordinaten-Suche über swisstopo.
- Konto selbst löschen, Rechtstexte auf Englisch.

## 26. Dez., zweite Runde (nach «Webseite über Nacht»)
- «Was magst du?» öffnet sich nicht mehr von selbst. Beim ersten Besuch steht dafür eine Karte auf der Startseite; das Fenster kommt auf Antippen, über den Filter, über «Für dich» oder im Profil. Das Konto-Popup wartet beim allerersten Besuch 20 statt 5 Sekunden.
- Bedienbarkeit (geprüft mit axe-core bei 390 px): Hauptbereich und Überschrift auf jeder Seite, Fenster und Menü schliessen mit Esc, Kalender mit lesbaren Zahlen auf hellen Feldern und vorgelesenem Datum.
