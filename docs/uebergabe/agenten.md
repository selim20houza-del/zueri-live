# Such-Agenten, Regeln und Quellen

Die Agenten sind geplante Aufgaben im claude.ai-Projekt «Place to be». Sie laufen dort **unabhängig von diesem Repository** weiter, auch wenn du in Claude Code arbeitest. Jeder Lauf startet einen neuen Thread im Projekt und schreibt über den Supabase-Connector direkt in die Live-Datenbank (Ersatz: SQL-Datei im Projektordner).

## Zeitplan (Zürcher Zeit)
| Wann | Agent | Was er macht |
| --- | --- | --- |
| Mo 05:29 | Andrang-Rückblick | Setzt `crowd_actual`/`crowd_note` nur mit Belegen, setzt DJ- und Label-Zugkraft aus `crowd_patterns.suggested_pull` (nie 5, senkt nie 4/5), pflegt `venues.capacity` |
| Mo 05:59 | Partys & Konzerte | Sucht Partys und Konzerte der Woche, speichert offizielle Flyer (Version vom 16. Dez. mit Flyer-Regeln; ältere Versionen ausgeschaltet) |
| Di 05:37 | Community Activities (neu, vom Gründer noch einzurichten) | Sucht offene Community-Treffen ausser Laufen: Gruppen-Sport, Sprach-Cafés, Spieleabende, Clean-ups, Repair Cafés, Tanz-Socials. Kategorie `run`. Auftrag zum Einfügen: `agent-community.md` |
| Mi 05:47 | Läufe, Pop-ups & Neueröffnungen | Sucht Running Clubs, Pop-ups und Eröffnungen für heute bis +11 Tage, mit neuen Eröffnungs-Quellen meetz.ch und Ron Orp und Flyer-Regeln (Version vom 16. Dez., erster Lauf 23. Dez.) |
| Do 05:43 | Labels & DJs | Ergänzt Line-ups, findet Labels, setzt Zugkraft 3/4 (mind. 2 Quellen), schlägt Kult-Kandidaten vor |
| Mi + Fr 16:37 | Tickets & Marketing | Ticketverkauf und Werbung pro Party/Konzert der nächsten 10 Tage: `ticket_status`, `buzz` 1–4, `event_signals`, passt Andrang mit Belegen an |
| Täglich 14:43 | Tages-Check | Prüft Events von heute und morgen an der Quelle: `cancelled` (nie löschen), `change_note` (max. 40 Zeichen, z. B. «Neu ab 23:00»), `checked_at` |

Die Agenten lassen sich nur im claude.ai-Projekt verwalten (nicht aus Claude Code). Die Texte lassen sich nicht direkt ändern: Für eine Änderung wird ein neuer Agent angelegt und der alte ausgeschaltet.

Kategorie `run` heisst in der App seit 18. Dez. «Community Activities»: Running Clubs plus andere offene Community-Treffen.

## Regeln für Andrang und Alter
- `crowd` 1–4 schätzen aus Grösse des Orts, Bekanntheit der Acts, Wochentag (Fr/Sa voller), «ausverkauft»/«wenige Tickets». Standard 2.
- `age_from`/`age_to`: typisches Alter des Publikums, Spanne max. ca. 15 Jahre.
- `min_age`: nur wenn Veranstalter oder Club es angibt (18, 20, 21), sonst leer.
- Bei Label-Nächten `organizer_slug` auf das Label setzen, nicht auf den Club.
- «Ausverkauft» im Ticketstatus ist ein gültiger Beleg für `crowd_actual` ≥ 3.

## Label-Zugkraft (`organizers.pull`)
- 1 klein, 2 normal, 3 zieht gut, 4 immer voll, **5 Kult-Label** (nur dann 4. Flamme «Legendär», und nur wenn Andrang 4).
- Vom Gründer gesetzt, nie ändern: **079me = 4, Addiction = 4, Warehouse = 5, Sanapa = 5**. Kult-Labels sind aktuell nur Warehouse und Sanapa.
- Agenten setzen Zugkraft selbst, aber streng: 4 braucht mind. 2 Quellen (wiederholt ausverkauft, grosse Clubs, starke Presse). Jede Änderung im Bericht mit Beleg auflisten, damit der Gründer widersprechen kann.
- **Kult (5) setzen Agenten nie selbst.** Sie schicken Kandidaten mit Pro und Contra (Jahre aktiv, ausverkaufte grosse Clubs, Bekanntheit über Zürich hinaus), der Gründer entscheidet. Kult soll selten bleiben (eine Handvoll in der Stadt).
- Sonderlauf 15. Dez.: Rakete = 4, Mad Katz = 3, Choke = 3, Terrazzza = 3, DJ Eric Prydz = 4.
- Entscheid 16. Dez.: Keiner der Kult-Kandidaten (Rakete, Addiction, Terrazzza, 079me, Choke) wird Kult. Kult nur bei voller Sicherheit (z. B. belegt mehrfach ausverkaufte grosse Clubs); Agenten geben eine klare Empfehlung ja/nein.
- Labels & DJs, 17. Dez.: Student.ZH = 3 (zwei ausverkaufte Nächte im Kaufleuten-Festsaal), DJs Marcel Dettmann = 3, Adam Ten = 3. Keine neuen Kult-Kandidaten.

## Flyer-Bilder
- `events.flyer_url`: direkter https-Link auf das Flyer-Bild (jpg, png, webp). `events.flyer_source`: Seite, auf der der Flyer steht. Die App zeigt «Flyer: <Seite>» als Quelle.
- Nur offizielle Flyer nehmen: Website des Veranstalters oder Clubs, offizielle Ticketseite (z. B. Eventfrog, Petzi, Resident Advisor). Am einfachsten das Vorschaubild der Seite (`og:image`).
- Keine Instagram- oder Facebook-Bildlinks (`cdninstagram.com`, `fbcdn.net`): sie laufen nach kurzer Zeit ab. Keine Bilder aus Google-Bildersuche, von Fotografen oder Fan-Seiten.
- Bilder werden nicht kopiert, sondern direkt von der Quelle geladen. Ausnahme: Flyer, die der Gründer oder ein Veranstalter in der App hochlädt, liegen im Supabase-Speicher `flyers` (Links mit `/storage/v1/object/public/flyers/`). Diese nie überschreiben. Lädt ein Bild nicht, zeigt die App einfach den farbigen Kopf wie bisher.
- Wenn ein Veranstalter das nicht möchte: Flyer im Admin-Bereich entfernen (Feld leer speichern).
- Einen Flyer, den der Gründer oder ein Veranstalter selbst gesetzt hat, nicht überschreiben.

## Neueröffnungen
- Nur kommende Eröffnungen mit Event (Party, DJ, Gratis-Kaffee/-Essen, Giveaways, Drop, Launch). Fokus: neue Cafés, Food-Spots, Marken. Kein normaler Laden, der einfach aufmacht.
- Beste Quellen (getestet 16. Dez.): **meetz.ch/de/openings** (Liste mit Datum, Detailseiten), dann **Ron Orp** («rons-tips»-Artikel über Websuche), Websuchen mit Datum.
- Schwach: Tsüri, Falstaff, Gault&Millau, zuri.net, zurichguru, Europaallee, Viadukt, Sihlcity, Eventfrog. Gesperrt: SHAB/Zefix, hoizueri, Ron-Orp-Archiv/-Markt, Instagram.
- Eröffnungen ohne Eröffnungstag im Zeitraum (oder ohne Party) kommen nicht als Event in die App, sondern nur in den Bericht unter «Kürzlich eröffnet».

## Clubs, die jeder Party-Agent bei jedem Lauf prüft
Hive, Exil, Supermarket, Zukunft, Kauz, Frieda's Büxe, Kaufleuten, Plaza, Palais Mascotte, Bogen F, Samigo, X-tra, Moods, Dynamo, Helsinki, Kanzlei, Gonzo, Longstreet Bar, Lobby 6 (genauen Namen und Adresse noch prüfen). Neue Clubs ergänzen und im Bericht melden.

## Gute Quellen
- zurichguru.com (wöchentliche Seiten «events-zuerich-…»), hoizueri.ch/en/orte/<ort>, Resident Advisor
- exil.club/events, moods.ch, kaufleuten.ch (zeigt «Vorverkauf ausverkauft»), plaza-zurich.ch, hiveclub-Shop
- cityrunning.ch (Läufe Di/Mi/Do 19:00, keine am 24. und 31.12.2026), foodfreaks.ch (Pop-up-Kalender)
- eventfrog, somo.social, guidle
- Für Line-ups: hiveclub.ch/events/<slug>/ (volle Line-ups), technoairlines.com/club/supermarket-zurich und Kauz-Seiten (Zeiten + Line-ups), supermarket.li, exil.club/events/*, de.ra.co/events/<id>, ra.co/dj/<name> (Follower). Die Stadtliste auf ra.co ist veraltet, die Agenda von zuri.net mischt Daten.
- Nicht lesbar: Instagram (gesperrt), seetickets.com, ticketcorner.ch, laylo.com. Geocoding-Dienste (nominatim, geo.admin.ch) sind im Netz der Agenten gesperrt: neue Orte brauchen Koordinaten aus anderen Quellen.

## Bekannte Einzelheiten
- WE-TRST Run Club (Wild Bowls, Bleicherweg 50, So 11:00 alle 2 Wochen): Winterpause im Dezember.
- Flohmarkt Kanzlei (Sa 07:20–16:00) ist als Pop-up mit Veranstalter `flohmarkt-kanzlei` eingetragen.
- Ort `warehouse-zrh` (Vulkanstrasse 126) ist temporär bis 19. Dez.
- Neueröffnungen wurden bisher kaum gefunden; ab 23. Dez. sucht der Mittwochs-Agent zusätzlich auf meetz.ch und Ron Orp.
