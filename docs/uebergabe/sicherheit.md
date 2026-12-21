# Sicherheits-Check (21. Dez. 2026)

Anlass: Instagram-Reel von @weareworthmaking mit 5 Sicherheits-Tools für «Vibe-Coding-Apps». Jedes Tool wurde vorher mit NVIDIA SkillSpector (v2.14.0, `--no-llm`) geprüft und dann auf Place to be angewendet.

## Die 5 Tools

| Tool | Quelle (geprüfter Stand) | SkillSpector | Einsatz bei uns |
| --- | --- | --- | --- |
| Security Guidance (Anthropic) | `anthropics/claude-plugins-official`, `plugins/security-guidance` @c9308d8, v2.0.27 | «DO NOT INSTALL», aber nur Fehlalarme: das Plugin enthält selbst die Suchmuster für gefährlichen Code (eval, 169.254.169.254, evil.com-Beispiele) und liest die Hook-Eingabe von stdin. Netz nur zu api.anthropic.com. | Im Repo eingeschaltet: `.claude/settings.json` + Projektregeln in `.claude/claude-security-guidance.md`. Einmal pro Mac installieren: `claude plugin install security-guidance@claude-plugins-official --scope project`. Cloud-Sitzungen laden es nicht. |
| TruffleHog | `trufflesecurity/trufflehog` Release v3.100.2, SHA-256 gegen offizielle Checksums geprüft | kein Skill, Programm | Ganze Git-Historie gescannt (28 Commits): **keine Schlüssel gefunden**. |
| Cloudflare Security Audit Skill | `cloudflare/security-audit-skill` @ff8913c | «DO NOT INSTALL», aber nur Fehlalarme: Test-Code ruft eine Nachbardatei mit exec() auf, Quellen-Links in HTML-Kommentaren, Beschreibungen von Angriffsarten. Keine versteckten Zeichen. Netz nur zu osv.dev und Paket-Registern. | Gezielte Prüfung (Guidance-Modus) von Server Actions, API-Routen, Supabase-Policies und Storage. Ein voller Audit bräuchte 50+ Agenten und eine Sandbox. |
| Strix | `usestrix/strix` @352d8da | Skills «DO NOT INSTALL» wegen `curl … \| bash`-Installationszeilen (Hinweis, kein Schadcode) | **Nicht ausgeführt**: braucht Docker und einen eigenen KI-API-Schlüssel und greift eine laufende App an. Nur gegen eine Vercel-Preview oder lokal starten, nie gegen die Live-Seite mit echten Nutzerdaten. |
| NVIDIA SkillSpector | PyPI `skillspector` v2.14.0 | (das Prüfwerkzeug selbst) | Wird für jeden Skill verwendet (feste Regel). |

## Funde in der App

| # | Fund | Stärke | Stand |
| --- | --- | --- | --- |
| 1 | Eingeloggte konnten über die öffentliche Supabase-API Name, Instagram und Einladungs-Code ihres Profils direkt ändern und so die Prüfungen der App umgehen. | niedrig | Behoben in Migration `0018_profile_columns.sql` (API darf nur noch `prefs` ändern). **Noch nicht live angewendet.** |
| 2 | Instagram aus dem Einreich-Formular wurde ungeprüft gespeichert und nach Freigabe beim Veranstalter als Link gezeigt (beliebige http-Adresse möglich). | niedrig | Behoben: gleiche Bereinigung wie im Profil (`lib/instagram-handle.ts`). |
| 3 | Flyer-Upload (`uploadFlyer`) geht ohne Login: Jeder kann Bilder bis 3 MB in den öffentlichen Speicher «flyers» laden, ohne Mengenlimit. | mittel | Offen, Entscheidung nötig: Login fürs Einreichen verlangen oder Limit pro Tag plus tägliches Aufräumen nicht verwendeter Dateien. |
| 4 | Supabase: «Leaked password protection» ist aus (Admin meldet sich mit Passwort an). | Einstellung | Offen: im Supabase-Dashboard unter Authentication einschalten (falls im Plan verfügbar). |

Ohne Befund: Cron-Routen (CRON_SECRET), Admin-Aktionen (isAdmin), Gäste-Uploads (Login, Zeitfenster, 10 pro Tag, Freigabe), Freunde/Crews (Server prüft Mitgliedschaft), Auth-Callback (nur erlaubte Weiterleitungen), Row Level Security auf allen Tabellen, `npm audit` der Produktions-Pakete (0 Lücken). Die `security definer`-Funktionen für Bewertungen und Push sind absichtlich öffentlich.
