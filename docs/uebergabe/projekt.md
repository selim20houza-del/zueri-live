# Projekt und Entscheidungen

## Vision
Eine App mit allen öffentlichen Events in der Stadt Zürich: Partys, Running Clubs, Neueröffnungen von Läden, Pop-ups und Konzerte. Zu jedem Event Zusatzinfos wie DJ bzw. Line-up, Veranstalter, Eintritt, Alter, Musikrichtung, Ort auf der Karte und Route. Cooler Look, sehr einfach zu bedienen, vor allem auf dem Handy (390 px Breite).

## Entscheidungen des Gründers

| Datum | Entscheidung |
| --- | --- |
| 9. Dez. | Events kommen von Veranstaltern **und** werden kuratiert, aber nur relevante, gute Events. |
| 9. Dez. | Tickets vorerst nur als Link zum Veranstalter. |
| 9. Dez. | Vorerst nur Stadt Zürich. |
| 9. Dez. | App auf Deutsch und Englisch. |
| 9. Dez. | Detailliertere Karte mit Umriss der Stadt Zürich. |
| 9. Dez. | Zielgruppe 18 bis 35: keine Events oder Eröffnungen für ältere Leute (z. B. Käseladen, klassisches Oratorium, Stricken). |
| 9. Dez. | DJs und Veranstalter als verlinkte Profile; Musikrichtungs-Filter unter Party (House, Afro, R&B, Hip-Hop …). |
| 10. Dez. | Name **Place to be** (vorher «Züri Live» / «Züri Events»). Repository heisst noch `zueri-live`; Umbenennen auf GitHub entscheidet der Gründer. |
| 18. Dez. | Kategorie «Running» heisst in der App neu **«Community Activities»** (interner Schlüssel bleibt `run`). Neue Startseite mit Kacheln (Hot links neben Party), Liste und Karte unter `/entdecken`. |
| 10. Dez. | Kategorien: **Party, Running, Neueröffnung, Pop-ups, Konzert**. Keine «Kultur» und kein «Markt & Food». Pop-ups = Pop-up-Foodspots, -Stores und -Märkte. |
| 10. Dez. | Design: schwarzer Grund, clean, Neon-Akzente (siehe unten). |
| 14. Dez. | Echte Events statt Beispieldaten; Beispiel-Events sind ausgeblendet (Status `rejected`). |
| 15. Dez. | Jedes Event bekommt ein **Hot-Ranking** (erwarteter Andrang) und eine typische Altersgruppe; Alter wird beim Onboarding abgefragt für persönliche Treffer. |
| 15. Dez. | Das **Label / Kollektiv** entscheidet am meisten, wie voll eine Party wird (mehr als Club oder Headliner). «079me im Samigo = sicher voll», «Addiction im Kaufleuten ist voller als Adam Ten im Kaufleuten». |
| 15. Dez. | 4. Flamme «Legendär» soll fast unmöglich sein: nur bei Kult-Labels (Zugkraft 5) **und** Andrang 4. |
| 15. Dez. | Der Gründer geht selten aus: Die Agenten setzen die Label-Zugkraft selbst (mit Belegen). **Kult-Status (5) vergibt nur der Gründer.** |
| 16. Dez. | Kult (5) nur für «die ganz krassen». Keiner der 5 Kandidaten (Rakete, Addiction, Terrazzza, 079me, Choke) wird Kult; Rakete bleibt 4. Kult-Labels bleiben nur **Sanapa und Warehouse**. Agenten sollen bei Kandidaten eine klare Empfehlung (ja/nein) geben. |
| 16. Dez. | Flyer-Bilder: ja, aber nur offizielle Bildlinks (Veranstalter, Club, Ticketseite), nie Instagram/Facebook. |
| 16. Dez. | Neueröffnungen: nur **kommende** und nur coole mit Event (Party, DJ, Gratis-Kaffee/-Essen, Giveaways, Drop, Launch), Fokus neue Cafés, Food-Spots, Marken. Nie ein normaler Laden, der einfach aufmacht, nie vergangene Eröffnungen als Event. |

## Design (umgesetzt)
- Hintergrund `#000`, Hauptakzent Neon-Lime `#d4ff3a`
- Kategorie-Farben: Party `#ff2e93`, Community Activities (früher Running) `#2ee6a6`, Neueröffnung `#ff8a1f`, Pop-ups `#22d3ff`, Konzert `#a66bff`
- Schwarzer Text auf farbigen Flächen, Karte wird zur Laufzeit dunkel eingefärbt (`darken()` in `EventMap`)

## Hot-Ranking
- `crowd` 1–4: Wenig Leute / Gut besucht / Voll / Sehr voll (Schätzung von Place to be, in der App so beschriftet)
- Label-Zugkraft (`organizers.pull`) zählt zuerst, ein stärkerer DJ (`artists.pull`) hebt um die halbe Differenz
- 4. Flamme «Legendär» nur bei Label-Zugkraft 5 und Andrang 4
- Ticketstatus und Buzz fliessen ein (Migration 0008)
