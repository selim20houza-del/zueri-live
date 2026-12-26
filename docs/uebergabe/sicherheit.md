# Sicherheits-Check (21. Dez. 2026)

Anlass: Instagram-Reel von @weareworthmaking mit 5 Sicherheits-Tools für «Vibe-Coding-Apps». Jedes Tool wurde vorher mit NVIDIA SkillSpector (v2.14.0, `--no-llm`) geprüft und dann auf Place to be angewendet.

## Die 5 Tools

| Tool | Quelle (geprüfter Stand) | SkillSpector | Einsatz bei uns |
| --- | --- | --- | --- |
| Security Guidance (Anthropic) | `anthropics/claude-plugins-official`, `plugins/security-guidance` @c9308d8, v2.0.27 | «DO NOT INSTALL», aber nur Fehlalarme: das Plugin enthält selbst die Suchmuster für gefährlichen Code (eval, 169.254.169.254, evil.com-Beispiele) und liest die Hook-Eingabe von stdin. Netz nur zu api.anthropic.com. | Im Repo eingeschaltet: `.claude/settings.json` + Projektregeln in `.claude/claude-security-guidance.md`. Einmal pro Mac installieren: `claude plugin install security-guidance@claude-plugins-official --scope project`. Cloud-Sitzungen laden es nicht. |
| TruffleHog | `trufflesecurity/trufflehog` Release v3.100.2, SHA-256 gegen offizielle Checksums geprüft | kein Skill, Programm | Ganze Git-Historie gescannt (28 Commits): **keine Schlüssel gefunden**. |
| Cloudflare Security Audit Skill | `cloudflare/security-audit-skill` @ff8913c | «DO NOT INSTALL», aber nur Fehlalarme: Test-Code ruft eine Nachbardatei mit exec() auf, Quellen-Links in HTML-Kommentaren, Beschreibungen von Angriffsarten. Keine versteckten Zeichen. Netz nur zu osv.dev und Paket-Registern. | Gezielte Prüfung (Guidance-Modus) von Server Actions, API-Routen, Supabase-Policies und Storage. Ein voller Audit bräuchte 50+ Agenten und eine Sandbox. |
| Strix | `usestrix/strix` @352d8da | Skills «DO NOT INSTALL» wegen `curl … \| bash`-Installationszeilen (Hinweis, kein Schadcode) | Am 21. Dez. auf Selims Mac gegen eine Kopie des Codes gelaufen (Docker, eigener API-Schlüssel, Kostenlimit 4.50 $). Nie gegen die Live-Seite oder eine Preview starten: beide nutzen die Live-Datenbank. |
| NVIDIA SkillSpector | PyPI `skillspector` v2.14.0 | (das Prüfwerkzeug selbst) | Wird für jeden Skill verwendet (feste Regel). |

## Funde in der App

| # | Fund | Stärke | Stand |
| --- | --- | --- | --- |
| 1 | Eingeloggte konnten über die öffentliche Supabase-API Name, Instagram und Einladungs-Code ihres Profils direkt ändern und so die Prüfungen der App umgehen. | niedrig | Behoben in Migration `0020_profile_columns.sql` (API darf nur noch `prefs` ändern). **Noch nicht live angewendet.** |
| 2 | Instagram aus dem Einreich-Formular wurde ungeprüft gespeichert und nach Freigabe beim Veranstalter als Link gezeigt (beliebige http-Adresse möglich). | mittel | Behoben: gleiche Bereinigung wie im Profil (`lib/instagram-handle.ts`) und Regel in der Datenbank (Migration 0022). |
| 3 | Flyer-Upload (`uploadFlyer`) geht ohne Login: Jeder konnte Bilder bis 3 MB in den öffentlichen Speicher «flyers» laden, ohne Mengenlimit. | mittel | Behoben nach Entscheid von Selim (Tageslimit statt Login): ohne Login höchstens 30 Flyer pro Tag für alle zusammen (`lib/flyer-upload.ts`), nicht verwendete Flyer aus «einreichungen/» löscht die tägliche Büro-Runde nach 7 Tagen (`lib/flyer-cleanup.ts`). |
| 4 | Supabase: «Leaked password protection» ist aus (Admin meldet sich mit Passwort an). | Einstellung | Offen: im Supabase-Dashboard unter Authentication einschalten (falls im Plan verfügbar). |
| 5 | Push-Anmeldung (`push_subscribe`, ohne Login) nahm jede Adresse an. Der tägliche Versand hätte an fremde Server geschickt, und langsame Adressen hätten den Versand für alle blockieren können. Gefunden von Strix. | mittel | Behoben: Migration `0021_push_endpoint.sql` (nur bekannte Push-Dienste) und Prüfung plus 5-Sekunden-Timeout in `/api/push/send` und `/api/push/remind`. **Migration noch nicht live.** |
| 6 | Einreichungen gingen auch direkt über die öffentliche API in die Datenbank, an allen Formular-Prüfungen vorbei (riesige Texte, beliebige Links). Veröffentlicht wird trotzdem nur nach Freigabe. Gefunden von Strix. | mittel | Behoben: Migration `0022_submission_checks.sql` (gleiche Regeln in der Datenbank). **Noch nicht live.** |

Ohne Befund: Cron-Routen (CRON_SECRET), Admin-Aktionen (isAdmin), Gäste-Uploads (Login, Zeitfenster, 10 pro Tag, Freigabe), Freunde/Crews (Server prüft Mitgliedschaft), Auth-Callback (nur erlaubte Weiterleitungen), Row Level Security auf allen Tabellen, `npm audit` der Produktions-Pakete (0 Lücken). Die `security definer`-Funktionen für Bewertungen und Push sind absichtlich öffentlich.

---

# Zweiter Sicherheits-Check (25. Dez. 2026)

Geprüft wurde alles, was seit dem 21. Dezember dazukam: Konten und Folgen (PR 35), Konto-Popup (PR 39), Künstler-Konten (PR 32), Kalender und Wochen-Tipp (PR 24), automatisches Posten auf Instagram (PR 36–38), PR 40–43.

So wurde geprüft: Code von Hand nach unseren Regeln in `.claude/claude-security-guidance.md`, TruffleHog v3.100.2 über die ganze Git-Historie, `npm audit`, Supabase Security Advisor und die Rechte in der Live-Datenbank (nur gelesen). Der Cloudflare-Skill lief diesmal **nicht**, Strix am 26. Dezember (siehe unten). Das Plugin «security-guidance» lädt in Cloud-Sitzungen nicht, seine Projektregeln wurden von Hand angewendet.

| # | Fund | Stärke | Behoben mit |
| --- | --- | --- | --- |
| 7 | Entfernte Freunde konnten sich mit dem alten Einladungs-Link selbst wieder als Freund eintragen und so Zusagen sehen. | mittel | Nach dem Entfernen oder Entfolgen eines Freundes gilt der alte Link nicht mehr, die App erstellt einen neuen (`lib/social.ts`, `lib/follow.ts`). |
| 8 | Instagram-Name war auf `/u/<name>` für alle sichtbar, obwohl Profil und Datenschutzerklärung «nur Freunde» sagen. | mittel | Nur noch Freunde und man selbst sehen ihn dort (`lib/follow.ts`). Bei Kommentaren und Gäste-Fotos bleibt er wie beschrieben öffentlich. |
| 9 | Fremde Seiten konnten die App (auch den Admin-Bereich) unsichtbar einbetten und Klicks abfangen. | mittel | Sicherheits-Header in `next.config.ts`. |
| 10 | Einreichungen und Push-Anmeldungen ohne Mengenlimit, Vorlieben und Folgen-Liste ohne Grössenlimit. | mittel | Migration `0028_security_limits.sql`: pro Tag 10 Einreichungen pro Person ohne Login und 20 pro Konto, 50 neue Push-Geräte pro Person, 300 Folgen pro Konto (siehe Fund 19). |
| 11 | Gäste-Uploads: Der Server prüfte nicht, ob die Datei wirklich da und ein Foto oder Video ist. Abgebrochene Uploads blieben liegen. | niedrig | Prüfung in `finishUpload` (`lib/media.ts`), tägliches Aufräumen (`lib/media-cleanup.ts`). |
| 12 | Wochen-Tipp-Versand ohne die Adress-Prüfung und das Zeitlimit aus Fund 5. | niedrig | Gleich wie bei den anderen Push-Routen. |
| 13 | Freigegebene Veranstalter konnten als «Instagram» einen beliebigen Link speichern; Kommentare gingen auch bei nicht veröffentlichten Events. | niedrig | `veranstalter/actions.ts` und Migration 0028. |

Zweite Durchsicht am 26. Dezember (Strix brach nach rund 4 Minuten und 1.63 USD ab, weil das API-Guthaben leer war, ohne Funde und ohne einen geprüften Bereich; danach Code nochmals gelesen):

| # | Fund | Stärke | Behoben mit |
| --- | --- | --- | --- |
| 14 | Viele erfundene oder langsame Geräte konnten den Push-Versand blockieren. Wer leer ausging, galt trotzdem als benachrichtigt. | mittel | `lib/push-send.ts`: 25 Geräte gleichzeitig, Zeitbudget, ungültige Geräte löschen, Verpasste am nächsten Tag nochmals (nur «Neue Events»). |
| 15 | Freigabe eines Kontos als «neu» verknüpfte still mit einem bestehenden Profil, wenn das Kürzel gleich war. | mittel | Freigabe wird abgebrochen und der Admin-Bereich zeigt einen Hinweis. |
| 16 | Einreichung unter dem Namen eines bestehenden Clubs war im Admin-Bereich nicht erkennbar. | niedrig | Warnung bei der Einreichung. |
| 17 | Bei einem Datenbankfehler konnte `leaveCrew` eine Crew löschen, auch ohne Mitgliedschaft. | niedrig | Mitgliedschaft und Fehler werden geprüft. |
| 18 | Kommentare unter dem Namen «Place to be …» möglich, Line-ups nicht veröffentlichter Events lesbar. | niedrig | Migration 0028. |

Zweiter Strix-Lauf am 26. Dezember (nur gegen eine Kopie des Codes, Stand c4f612c, 2.05 USD): Er las API-Routen, Server-Aktionen und alle Migrationen und meldete einen Fund. Vor dem Schlussbericht brach er mit einem Fehler der Schnittstelle ab. Strix hat deshalb **keinen Bereich ausdrücklich als sauber bestätigt**, Login-Seiten, Oberfläche, Büro-Runden und die Instagram-Schnittstelle nur teilweise gelesen und keine laufende App angegriffen.

| # | Fund | Stärke | Behoben mit |
| --- | --- | --- | --- |
| 19 | Die Limits für Einreichungen, Flyer und Push-Geräte galten für alle zusammen. Eine Person ohne Login konnte sie aufbrauchen und die Funktion für alle sperren. Erfundene Push-Geräte blieben gespeichert. Gefunden von Strix. | mittel | Limits pro Person nach IP-Adresse (nur als Hash, höchstens 2 Tage): 10 Einreichungen, 5 Flyer, 50 neue Push-Geräte pro Tag (Migration 0028, `lib/visitor-limit.ts`). Geräte, die an 5 Tagen nacheinander scheitern, werden gelöscht (`push_result`). |

Restrisiko bei 19: Wer viele IP-Adressen hat, kann die Notbremsen für alle weiterhin erreichen (30 Flyer pro Tag, 2000 neue Push-Geräte pro Stunde). Das Einreich-Formular hat keine solche Notbremse für alle. Nach dem Live-Schalten prüfen: Kommt `cf-connecting-ip` in der Datenbank an (`private.rate_hits` bekommt nach einer Push-Anmeldung eine Zeile «push»)? Sonst gelten dort nur die Notbremsen.

Bewusst so gelassen: Gäste-Fotos sind vor der Freigabe über ihren zufälligen Direktlink abrufbar, freigegebene Veranstalter können Flyer ohne neue Prüfung tauschen, und ein freigegebener Instagram-Post bleibt nach einer Änderung durch einen Admin freigegeben. Nutzer-IDs bei Kommentaren und Gäste-Fotos sind öffentlich lesbar (zufällige Kennungen).

**Migration 0028 ist erst nach Freigabe durch Selim live.** Die App läuft auch ohne sie, die Limits pro Person gelten aber erst mit ihr.

Live-App von aussen (www.placetobezh.ch, nur einzelne normale Seitenaufrufe): Admin-Seiten zeigen ohne Login nur «Nur für Admins», Cron-Routen antworten mit 401, keine geheimen Schlüssel in den JavaScript-Dateien der Startseite, HTTPS erzwungen.

Ohne Befund: keine Schlüssel in der Git-Historie, `npm audit` 0 Lücken, Row Level Security auf allen Tabellen, Instagram-Schlüssel nur für den Server lesbar (Vault), Admin-Aktionen und Cron-Routen geschützt, Weiterleitungen nach dem Login nur auf eigene Seiten.

Offen:
- Admin-Konto hat keinen zweiten Faktor (MFA). Es kann Events ändern, Nutzer-E-Mails sehen und Instagram-Posts freigeben, deshalb wäre das der nächste sinnvolle Schritt. Bis dahin: langes, einmaliges Passwort.
- «Leaked password protection» braucht den Supabase-Pro-Plan.
- Die neue Datei-Prüfung bei Gäste-Uploads ist noch nicht mit dem echten Supabase-Speicher getestet (bisher gab es keine Uploads).
