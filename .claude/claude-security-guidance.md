# Sicherheitsregeln für Place to be (web/)

Zusatzregeln für das Plugin «security-guidance». Die App ist Next.js 16 mit Supabase.

- `supabaseService()` (geheimer Schlüssel, umgeht Row Level Security) nur auf dem Server und nur nach eigener Prüfung: `currentUser()` für Nutzer-Daten (immer mit `.eq("user_id", user.id)` bzw. `.eq("id", user.id)`), `isAdmin()` für Admin-Aktionen, `CRON_SECRET` für Cron-Routen.
- Jede Server Action (`"use server"`) ist ein öffentlicher Endpunkt. Eingaben dort selbst prüfen (Länge, Format, erlaubte Werte), auch wenn das Formular es schon tut.
- Neue Tabellen in `web/supabase/migrations/` immer mit `enable row level security` und passenden Policies. Spalten, die nur der Server setzen darf, nicht per Policy für `authenticated` beschreibbar machen.
- `security definer`-Funktionen: `set search_path = public`, `revoke all ... from public` und nur gezielt an `anon`/`authenticated` freigeben.
- Links aus Nutzer-Eingaben (Ticket, Flyer, Instagram) nur mit `https://` bzw. als bereinigter Instagram-Name speichern. Nie `dangerouslySetInnerHTML` mit Nutzer-Text.
- Keine Schlüssel im Code oder in Migrationen. Geheimnisse gehören in Vercel-Umgebungsvariablen (siehe `web/README.md`).
- Datei-Uploads: Typ an den ersten Bytes prüfen, Grösse begrenzen, Menge pro Person begrenzen.
