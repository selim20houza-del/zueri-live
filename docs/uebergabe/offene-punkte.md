# Offene Punkte und Ideen

Stand: 19. Dez. 2026. Alle Pull Requests (bis 17) sind gemergt, nichts wartet auf einen Merge.

## Als Nächstes (Gründer)
1. **Mit 5–10 Freunden testen:** Link https://place-to-be-bay.vercel.app schicken, Rückmeldungen sammeln (Bedienung auf dem Handy, fehlende Events, Fehler).
2. **Agenten «Community Activities» einrichten:** im claude.ai-Projekt eine geplante Aufgabe «Jeden Dienstag 05:37» mit dem Text aus [agent-community.md](agent-community.md) anlegen. Bis dahin gibt es in dieser Kategorie nur Running Clubs.
3. **Korb im Büro abarbeiten** (`/admin/buero`): Stand 19. Dez. 12 offene Aufgaben (4 von Natascha, z. B. fehlende Line-ups; 8 Partner-Kandidaten von Valentina).
4. **Push selbst testen:** Auf dem iPhone die App zum Home-Bildschirm hinzufügen, Benachrichtigungen einschalten, einem DJ oder Label folgen. Stand 19. Dez.: 0 Geräte angemeldet.

## Ideen vom Konkurrenten Mapin (19. Dez., PR «Mapin-Funktionen»)
- Gebaut: «Jetzt live» (Filter, Abzeichen, Leiste auf der Startseite), Erinnerung am Morgen des Event-Tags (Push, Cron `/api/push/remind` 08:13 UTC), Kommentare unter Events, Bewertungen «Wie war's?» (Event-Seite, Veranstalter-Profil, Profil).
- Freunde (Entscheid Gründer 19. Dez.): Einladungs-Link `/freunde/<code>` im Profil, danach sehen Freunde gegenseitig, wer zu welchem Event geht (Event-Seite, Liste, «Für dich»). Fremde sehen nichts; «Ich gehe hin» bleibt sonst privat.
- Nach dem Merge: Migrationen `0015_social.sql` und `0016_friends.sql` in Supabase einspielen. Vorher bleiben Kommentare, Bewertungen und Freunde unsichtbar, der Rest funktioniert.
- Noch offen, Entscheid Gründer: Instagram verknüpfen, Tickets direkt in der App kaufen.

## Gäste-Fotos, Kalender, Veranstalter-Konto, Wochen-Tipp (19. Dez., PR 24)
- Gebaut auf PR 22 (zuerst PR 22 mergen). Details in [technik.md](technik.md).
- Nach dem Merge: Migration `0017_fotos_veranstalter_tipp.sql` einspielen (nach `0015` und `0016`). Vorher bleiben Gäste-Fotos, Veranstalter-Konten und der Wochen-Tipp unsichtbar bzw. tun nichts; «In Kalender speichern» geht sofort.
- Ideen für später: Videos von Gästen, Veranstalter bekommen eine E-Mail bei Freigabe, Wochen-Tipp-Link auf der Startseite.

## Später
5. Events ohne Zeiten nachtragen (Tages-Check vom 17. Dez.): PURA (Exil), Claudia Masika (Moods), ARCHIVE 404 (Supermarket). Die Agenten versuchen es weiter.
6. Flyer-Hochladen ist gebaut (PR 19, Migration 0014). Ältere hochgeladene Bilder werden nicht automatisch gelöscht; bei Bedarf im Supabase-Speicher `flyers` aufräumen.
7. Stadtgrenze in `web/src/lib/geo.ts` ist vereinfacht: durch offizielle Daten von data.stadt-zuerich.ch ersetzen.
8. «Lobby 6» als Club: genauen Namen und Adresse prüfen.
9. Mobile App (iPhone/Android, z. B. Expo). Veranstalter tragen selbst ein (Formular `/submit` mit Freigabe gibt es schon).
10. Repository eventuell in «place-to-be» umbenennen (entscheidet der Gründer; Vercel und Claude-Zugänge danach prüfen).
11. Zugriff von Cloud-Sitzungen auf den Laptop (Remote Control, Ordner `~/Desktop/place-to-be`): klappte am 18. Dez. trotz richtiger Einstellungen nicht («not_available»). Ausweg: Sitzung direkt in der Claude-App auf dem Laptop starten.

## Erledigt seit der ersten Übergabe (16. Dez.)
- PR 2 (Datenbank-Sicherheit) gemergt und live.
- Flyer-Bilder: PR 10 gemergt, Felder live, die Such-Agenten speichern offizielle Flyer.
- Kult-Kandidaten entschieden: keiner wird Kult (siehe [projekt.md](projekt.md)).
- Neue Eröffnungs-Quellen (meetz.ch, Ron Orp) im Mittwochs-Agenten.
- Push-Benachrichtigungen und digitales Büro live (17. Dez.): die vier Vercel-Variablen sind eingetragen, das Büro macht jeden Morgen eine Runde.
- Büro-«Korb» mit Aufgaben für den Gründer (PR 13, Migration 0013).
- Schneller: Server in Dublin, Events 60 Sek. zwischengespeichert (PR 14).
- Admin-Anmeldung mit Passwort, auch auf dem Handy; Passwort ist gesetzt (PR 15).
- Neue Startseite mit Kacheln; «Running» heisst «Community Activities» (PR 16).
