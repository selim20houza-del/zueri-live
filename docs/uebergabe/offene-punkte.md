# Offene Punkte und Ideen

Stand: 17. Dez. 2026. Alle Pull Requests sind gemergt, nichts wartet auf einen Merge.

## Als Nächstes
1. **Mit 5–10 Freunden testen:** Link https://place-to-be-bay.vercel.app schicken, Rückmeldungen sammeln (Bedienung auf dem Handy, fehlende Events, Fehler).
2. **Push-Benachrichtigungen live schalten:** Code ist gebaut (neues Event von gefolgten DJs/Veranstaltern, einmal am Tag). Fehlt noch: Migration 0011 auf der Live-DB (nach OK des Gründers) und die vier Umgebungsvariablen in Vercel (siehe [technik.md](technik.md#push-benachrichtigungen)).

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
