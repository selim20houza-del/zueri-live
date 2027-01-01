# Offene Punkte und Ideen

Stand: 19. Dez. 2026. Alle Pull Requests (bis 17) sind gemergt, nichts wartet auf einen Merge.

## Als Nächstes (Gründer)
1. **Mit 5–10 Freunden testen:** Link https://place-to-be-bay.vercel.app schicken, Rückmeldungen sammeln (Bedienung auf dem Handy, fehlende Events, Fehler).
2. **Agenten «Community Activities» einrichten:** im claude.ai-Projekt eine geplante Aufgabe «Jeden Dienstag 05:37» mit dem Text aus [agent-community.md](agent-community.md) anlegen. Bis dahin gibt es in dieser Kategorie nur Running Clubs.
3. **Korb im Büro abarbeiten** (`/admin/buero`): Stand 19. Dez. 12 offene Aufgaben (4 von Natascha, z. B. fehlende Line-ups; 8 Partner-Kandidaten von Valentina).
4. **Push selbst testen:** Auf dem iPhone die App zum Home-Bildschirm hinzufügen, Benachrichtigungen einschalten, einem DJ oder Label folgen. Stand 19. Dez.: 0 Geräte angemeldet.

## Kalender, Veranstalter-Konto, Wochen-Tipp (19./20. Dez., PR 24)
- Details in [technik.md](technik.md). Gäste-Fotos und -Videos kommen aus PR 22.
- PR 24 gemergt und Migration 0023 live (21. Dez.). Dazu Kalender-Ansicht `/kalender`.
- Eigene Profile auch für DJs/Artists (Wunsch Gründer 21. Dez., nur mit seiner Freigabe): Migration `0024_artist_accounts.sql` nach dem Merge einspielen. Vorher gehen nur Club-Anträge.
- Ideen für später: Veranstalter bekommen eine E-Mail bei Freigabe, Wochen-Tipp-Link auf der Startseite.

## Später
5. Events ohne Zeiten nachtragen (Tages-Check vom 17. Dez.): PURA (Exil), Claudia Masika (Moods), ARCHIVE 404 (Supermarket). Die Agenten versuchen es weiter.
6. Freunde, Crews und «Jetzt live» (Ideen von der Konkurrenz-App Mapin): gebaut, Migration `0015_social.sql` muss vor dem Merge live eingespielt werden. Nicht übernommen (bewusst): Live-Standort/Kompass, Ticketverkauf, Community-Fotos (Datenschutz, Haftung, Moderation). Rechtliches (Impressum, Datenschutzerklärung, Konto löschen) steht noch aus.
   - Weitere Mapin-Ideen (PR 22, 20. Dez.): Erinnerung am Morgen des Event-Tags (Push, Cron `/api/push/remind` 08:13 UTC), Kommentare, Bewertungen «Wie war's?», Instagram im Profil (Seite Freunde), Fotos und Videos von Gästen (ab Beginn bis 3 Tage nach dem Event, erst nach Freigabe im Admin-Bereich sichtbar, Speicher «gaeste»). Migration `0017_gaeste.sql` ist live eingespielt (20. Dez.). Tickets: bleibt beim Link zum Veranstalter (Entscheid Gründer 20. Dez.).
7. Flyer-Hochladen ist gebaut (PR 19, Migration 0014). Ältere hochgeladene Bilder werden nicht automatisch gelöscht; bei Bedarf im Supabase-Speicher `flyers` aufräumen.
7. Stadtgrenze in `web/src/lib/geo.ts` ist vereinfacht: durch offizielle Daten von data.stadt-zuerich.ch ersetzen.
8. «Lobby 6» als Club: genauen Namen und Adresse prüfen.
9. Mobile App (iPhone/Android, z. B. Expo). Veranstalter tragen selbst ein (Formular `/submit` mit Freigabe gibt es schon).
10. Repository eventuell in «place-to-be» umbenennen (entscheidet der Gründer; Vercel und Claude-Zugänge danach prüfen).
11. Zugriff von Cloud-Sitzungen auf den Laptop (Remote Control, Ordner `~/Desktop/place-to-be`): klappte am 18. Dez. trotz richtiger Einstellungen nicht («not_available»). Ausweg: Sitzung direkt in der Claude-App auf dem Laptop starten.

## Konten und Folgen (21. Dez.)
- Eigener SMTP-Absender in Supabase eintragen, sonst kommen Bestätigungs-Mails nur bei Team-Mitgliedern an (siehe [technik.md](technik.md)).
- E-Mail-Vorlagen aus `web/supabase/email/` in Supabase einfügen (Confirm signup, Magic Link, Reset Password).
- Später: Benachrichtigung «X folgt dir jetzt».
- Konto selbst löschen: gebaut am 26. Dez. (Profil, ganz unten; `web/src/lib/account.ts`).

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

## Rechtliches (PR «Impressum, Datenschutz, Nutzungsbedingungen», 20. Dez.)
- Seiten `/impressum`, `/datenschutz`, `/nutzungsbedingungen`. Alle Angaben zum Betreiber stehen in `web/src/lib/legal.ts`.
- Betreiber: Selim Houza (Privatperson), Wright-Strasse 59, 8152 Opfikon, hallo@placetobezh.ch (Infomaniak). Mindestalter fürs Konto: 16 (Vorschlag).
- Melde-Seite `/melden` (vorausgefüllte E-Mail an hallo@placetobezh.ch). Link unter jedem Event. PR 22 bringt «Melden» bei Kommentaren und Gäste-Medien sowie den Pflicht-Haken beim Hochladen.
- Die Texte sind eine Vorlage und keine Rechtsberatung.

## Nach dem Merge von «Webseite über Nacht» (26. Dez.)
- **Google:** `www.placetobezh.ch` ist in der Search Console mit dem Google-Konto des Gründers eingetragen (1. Jan. 2027). Die Datei `web/public/googlea75a7ad194fec7f6.html` bestätigt die Inhaberschaft und darf nicht gelöscht werden.
- Die englischen Rechtstexte (`web/src/components/LegalEn.tsx`) sind eine Übersetzung. Verbindlich ist der deutsche Text; Änderungen immer an beiden Orten machen.
