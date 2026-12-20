# Place to be

Web-App mit allen Events in Zürich für Leute zwischen 18 und 35: Partys, Running Clubs, Neueröffnungen und Konzerte.
Auf Deutsch und Englisch, mit Karte, Profilen für DJs und Veranstalter, „Für dich“-Feed, Merken, Folgen und „Ich gehe hin“.

## Was drin ist

| Seite | Was sie macht |
| --- | --- |
| `/` | Startseite mit Kacheln: Heute Nacht, Hot, je eine Kachel pro Kategorie, Für dich, Karte, Gemerkt, Gratis |
| `/entdecken` | Liste und Karte mit Filtern (Für dich, Heute Nacht, Gratis, Kategorie, Musikrichtung). Startfilter per Link: `?kat=party`, `?tag=night`, `?hot=1`, `?gratis=1`, `?q=…`, `?ansicht=karte` |
| `/events/[id]` | Event mit Line-up, Veranstalter, Karte, Heimweg (ZVV-Nachtnetz), Ich gehe hin, WhatsApp-Teilen, Route |
| `/artists/[slug]`, `/organizers/[slug]` | Profile mit Folgen-Knopf und kommenden Events |
| `/submit` | Formular, über das Veranstalter Events einreichen |
| `/admin` | Eingereichte Events prüfen und freischalten, Events offline nehmen |
| `/admin/login` | Admin-Anmeldung mit E-Mail und Passwort (Link ganz unten auf der Startseite), auch für die App auf dem Home-Bildschirm |
| `/admin/buero` | Digitales Büro: KI-Mitarbeiterinnen mit täglichen Runden |
| `/login` | Login per E-Mail-Link (ohne Passwort) |

Ohne Login werden Merkliste, Zusagen und Folgen im Browser gespeichert, mit Login in der Datenbank.

## Lokal starten (Demo-Modus)

Ohne Datenbank läuft die App mit Beispieldaten:

```bash
cd web
npm install
npm run dev
```

Dann http://localhost:3000 öffnen.

## Mit echter Datenbank (Supabase)

1. Auf https://supabase.com ein kostenloses Projekt anlegen (Region Zürich/Frankfurt).
2. Im Dashboard unter **SQL Editor** nacheinander die Dateien in `supabase/migrations/` ausführen (0001, 0002, …).
3. Optional für Beispieldaten: `supabase/seed.sql` ausführen.
4. `.env.example` nach `.env.local` kopieren und URL und Publishable Key aus **Settings > API** eintragen.
5. Unter **Authentication > URL Configuration** die Adresse der App als Site URL eintragen und `https://<deine-domain>/auth/callback` als Redirect URL.
6. Dich selbst zum Admin machen: einmal über `/login` anmelden, dann im SQL Editor:
   ```sql
   update profiles set is_admin = true where id = (select id from auth.users where email = 'deine@email.ch');
   ```

## Push-Benachrichtigungen einrichten

Wer einem DJ oder Veranstalter folgt, bekommt eine Nachricht, wenn es neue Events gibt (einmal am Tag, zusammengefasst).

1. Migration `supabase/migrations/0011_push.sql` im SQL Editor ausführen.
2. Schlüssel erzeugen: `npx web-push generate-vapid-keys`
3. In Vercel unter **Settings > Environment Variables** eintragen:
   - `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: Public Key aus Schritt 2
   - `VAPID_PRIVATE_KEY`: Private Key aus Schritt 2
   - `SUPABASE_SECRET_KEY`: Secret Key aus Supabase (**Settings > API Keys**)
   - `CRON_SECRET`: ein langes, zufälliges Passwort
4. Neu deployen. Vercel ruft dann jeden Tag `/api/push/send` auf (siehe `vercel.json`).

Auf dem iPhone gehen Benachrichtigungen nur, wenn die App auf dem Home-Bildschirm ist.

## Flyer hochladen

Im Admin-Bereich (bei Einreichungen und bei jedem Live-Event) und im Einreich-Formular gibt es «📷 Flyer hochladen». Das Bild wird auf dem Gerät verkleinert (max. 1600 px, JPEG) und über den Server in den Supabase-Speicher `flyers` geladen (Ordner `admin/` bzw. `einreichungen/`). Der Server prüft Grösse (max. 3 MB) und Bildtyp. Braucht Migration `0014_flyer_storage.sql` und `SUPABASE_SECRET_KEY` in Vercel. Ein Link einfügen geht weiterhin.

## Digitales Büro

Unter `/admin/buero` (nur für Admins) arbeiten fünf KI-Mitarbeiterinnen: Tatjana (Empfang), Natascha (Qualität), Valentina (Verkauf & Partner), Jasmina (Community & Abos) und Svetlana (Technik & Support). Jeden Morgen machen sie eine Runde und melden, was zu tun ist. Was du selbst machen musst, legen sie dir in den **Korb** oben auf der Seite; dort hakst du es ab.

Einrichtung: Migrationen `supabase/migrations/0012_office.sql` und `0013_office_tasks.sql` ausführen. In Vercel braucht es `SUPABASE_SECRET_KEY` und `CRON_SECRET` (gleich wie bei den Push-Benachrichtigungen).

## Online stellen (Vercel)

1. Repository auf https://vercel.com importieren und als **Root Directory** `web` wählen.
2. Die zwei Umgebungsvariablen aus `.env.local` eintragen.
3. Deploy. Danach die Vercel-Adresse in Supabase als Site URL und Redirect URL eintragen (Schritt 5 oben).

## Technik

- Next.js 16 (App Router), React 19, TypeScript
- Supabase (Postgres, Login, Row Level Security)
- MapLibre GL mit Karten von OpenFreeMap (gratis, ohne API-Key)
- Installierbar als Web-App aufs Handy (`public/manifest.webmanifest`)

## Offene Punkte

- Die Stadtgrenze in `src/lib/geo.ts` ist vereinfacht. Ersetzen durch die offiziellen Geodaten der Stadt Zürich (data.stadt-zuerich.ch).
- Flyer-Bilder für Events (Supabase Storage).
- Beispieldaten neu erzeugen: `npx tsx scripts/gen-seed.ts`.

## Freunde, Crews und «Jetzt live»
- **Jetzt live**: Events, die gerade laufen (Beginn erreicht, Ende nicht), bekommen ein rotes Abzeichen, einen pulsierenden Punkt auf der Karte, einen Filter-Chip und einen Balken auf der Startseite (`/entdecken?tag=live`). Wird im Browser berechnet (`src/lib/live.ts`).
- **Freunde** (`/freunde`): Jede Person hat einen Einladungs-Link `/f/<code>`. Wer ihn annimmt, ist befreundet (beide Richtungen). Freunde sehen gegenseitig «Ich gehe hin» (nicht die Merkliste): in der Liste («Tim geht hin») und auf der Event-Seite.
- **Crews** (`/crews`): Gruppen mit Einladungs-Link `/c/<code>`. Auf der Event-Seite «Mit Crew planen», in der Crew abstimmen (Dabei, Vielleicht, Nein).
- Alles läuft über Server Actions in `src/lib/social.ts` mit dem Secret Key; die Tabellen aus Migration `0015_social.sql` sind über die öffentliche API gesperrt. Nach dem Login per E-Mail-Link führt ein Cookie `next` zurück zur Einladung.
