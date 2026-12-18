# Offene Punkte und Ideen

Stand: 17. Dez. 2026. Alle Pull Requests sind gemergt, nichts wartet auf einen Merge.

## Als Nächstes
1. **Mit 5–10 Freunden testen:** Link https://place-to-be-bay.vercel.app schicken, Rückmeldungen sammeln (Bedienung auf dem Handy, fehlende Events, Fehler).
2. **Push-Benachrichtigungen live schalten:** Code ist gebaut (neues Event von gefolgten DJs/Veranstaltern, einmal am Tag). Migration 0011 ist live (17. Dez.). Fehlt noch: die vier Umgebungsvariablen in Vercel (siehe [technik.md](technik.md#push-benachrichtigungen)).
   Das gleiche gilt fürs **digitale Büro** (`/admin/buero`, Migration 0012 live): ohne `SUPABASE_SECRET_KEY` und `CRON_SECRET` in Vercel gibt es keine Runden.

3. **Neuen Agenten «Community Activities» einrichten** (18. Dez.): im claude.ai-Projekt eine geplante Aufgabe «Jeden Dienstag 05:37» mit dem Text aus [agent-community.md](agent-community.md) anlegen.

## Später
3. Events ohne Zeiten nachtragen (Tages-Check vom 17. Dez.): PURA (Exil), Claudia Masika (Moods), ARCHIVE 404 (Supermarket). Die Agenten versuchen es weiter.
4. Flyer: später evtl. Hochladen für Veranstalter über Supabase Storage.
5. Stadtgrenze in `web/src/lib/geo.ts` ist vereinfacht: durch offizielle Daten von data.stadt-zuerich.ch ersetzen.
6. «Lobby 6» als Club: genauen Namen und Adresse prüfen.
7. Mobile App (iPhone/Android, z. B. Expo). Veranstalter tragen selbst ein (Formular `/submit` mit Freigabe gibt es schon).
8. Repository eventuell in «place-to-be» umbenennen (entscheidet der Gründer; Vercel und Claude-Zugänge danach prüfen).

## Erledigt seit der ersten Übergabe (16. Dez.)
- PR 2 (Datenbank-Sicherheit) gemergt und live.
- Flyer-Bilder: PR 10 gemergt, Felder live, die Such-Agenten speichern offizielle Flyer.
- Kult-Kandidaten entschieden: keiner wird Kult (siehe [projekt.md](projekt.md)).
- Neue Eröffnungs-Quellen (meetz.ch, Ron Orp) im Mittwochs-Agenten.
