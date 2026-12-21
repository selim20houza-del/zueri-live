# Übergabe: alles, was bis jetzt gemacht wurde

Stand: 19. Dezember 2026. Dieser Ordner fasst die bisherige Arbeit an **Place to be** zusammen, damit eine neue Claude-Code-Sitzung (z. B. in der Mac-App) ohne Vorwissen weiterarbeiten kann.

| Datei | Inhalt |
| --- | --- |
| [projekt.md](projekt.md) | Idee, Zielgruppe und alle Entscheidungen des Gründers (Kategorien, Design, Sprache, Gebiet) |
| [technik.md](technik.md) | Technik, Live-Setup (Supabase, Vercel), Datenbank-Migrationen und ihr Live-Stand, Pull Requests |
| [agenten.md](agenten.md) | Die geplanten Such-Agenten, ihre Regeln (Andrang, Label-Zugkraft, Kult-Labels), Clubs und gute Quellen |
| [offene-punkte.md](offene-punkte.md) | Was noch offen ist und nächste Ideen |
| [verlauf.md](verlauf.md) | Was seit dem 16. Dez. passiert ist (letzte Agenten-Läufe, Änderungen) |
| [sicherheit.md](sicherheit.md) | Sicherheits-Check vom 21. Dez. 2026: geprüfte Tools (TruffleHog, Security Guidance, Cloudflare Audit, Strix, SkillSpector) und Funde |
| [agent-community.md](agent-community.md) | Auftrag für den neuen Such-Agenten «Community Activities» (vom Gründer im claude.ai-Projekt einzurichten) |

## Kurz zusammengefasst

- **App:** Place to be (früher «Züri Live»), alle öffentlichen Events in der Stadt Zürich für 18- bis 35-Jährige auf einer Karte.
- **Live:** https://place-to-be-bay.vercel.app (Achtung: `place-to-be.vercel.app` gehört jemand anderem).
- **Code:** dieses Repository, die echte App liegt in `web/`, der alte Prototyp in `index.html`.
- **Datenbank:** Supabase-Projekt `ctvivoocverpazwwdwcs` (Region Irland, eu-west-1).
- **Alle Pull Requests (1–17) sind gemergt**, `main` ist live. Nichts wartet auf einen Merge.
- **Automatik:** Mehrere geplante Agenten suchen Events und prüfen Andrang, Tickets und Absagen. Sie laufen im claude.ai-Projekt «Place to be», nicht in diesem Repository (siehe [agenten.md](agenten.md)).

## Wichtig für neue Sitzungen

- Keine Passwörter, Schlüssel oder Tokens in dieses Repository schreiben. Die Supabase-Schlüssel stehen nur in Vercel bzw. in `web/.env.local` (nicht eingecheckt).
- Datenbank-Änderungen immer als neue Datei in `web/supabase/migrations/` (fortlaufend nummeriert) und erst nach OK des Gründers auf die Live-Datenbank anwenden.
- Werte, die der Gründer selbst gesetzt hat (z. B. Label-Zugkraft), nie überschreiben.
