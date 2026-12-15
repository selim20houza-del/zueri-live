// Beispieldaten für die Entwicklung und für den Start ohne Datenbank.
// Events, DJs und Veranstalter sind erfunden, die Locations sind echte Orte in Zürich
// (Adressen und Koordinaten wo möglich aus docs/orte.md, swisstopo).
// Daten werden relativ zu heute berechnet, damit immer etwas läuft.
import type { Artist, Category, EventItem, L10n, Organizer, Venue } from "./types";
import { zurichISO } from "./time";

const l = (de: string, en?: string): L10n => ({ de, en: en ?? de });
const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const VENUES: Record<string, Venue> = Object.fromEntries(
  (
    [
      ["landesmuseum", "Landesmuseum, Platzspitz", "Museumstrasse 2, 8001 Zürich", "Kreis 1", 47.37902, 8.54057, "Bahnhofquai/HB"],
      ["moods", "Moods im Schiffbau", "Schiffbaustrasse 6, 8005 Zürich", "Kreis 5", 47.38884, 8.51867, "Schiffbau"],
      ["zukunft", "Zukunft", "Dienerstrasse 33, 8004 Zürich", "Kreis 4", 47.3765, 8.527, "Stauffacher"],
      ["fjell", "Fjell Outdoor Store", "Löwenstrasse 29, 8001 Zürich", "Kreis 1", 47.3755, 8.537, "Löwenplatz"],
      ["buexe", "Frieda's Büxe", "Friedaustrasse 23, 8003 Zürich", "Kreis 3", 47.373, 8.5175, "Bahnhof Wiedikon"],
      ["triemli", "Bahnhof Triemli", "Birmensdorferstrasse 495, 8055 Zürich", "Kreis 9", 47.3655, 8.4955, "Triemli"],
      ["viadukt21", "Im Viadukt, Bogen 21", "Viaduktstrasse 21, 8005 Zürich", "Kreis 5", 47.386, 8.5275, "Limmatplatz"],
      ["hallenstadion", "Hallenstadion", "Wallisellenstrasse 45, 8050 Zürich", "Oerlikon", 47.41117, 8.55222, "Hallenstadion"],
      ["hive", "Hive Club", "Geroldstrasse 5, 8005 Zürich", "Kreis 5", 47.3854, 8.5205, "Hardbrücke"],
      ["rotefabrik", "Rote Fabrik", "Seestrasse 395, 8038 Zürich", "Wollishofen", 47.34344, 8.53586, "Rote Fabrik"],
      ["sneakerlab", "Sneaker Lab", "Langstrasse 120, 8004 Zürich", "Kreis 4", 47.379, 8.528, "Langstrasse"],
      ["utoquai", "Bellevue, Utoquai", "Utoquai 2, 8008 Zürich", "Kreis 8", 47.3655, 8.5475, "Bellevue"],
      ["kauz", "Kauz", "Ausstellungsstrasse 21, 8005 Zürich", "Kreis 5", 47.38152, 8.53696, "Museum für Gestaltung"],
      ["landiwiese", "Landiwiese", "Mythenquai 61, 8002 Zürich", "Kreis 2", 47.355, 8.5355, "Landiwiese"],
      ["komplex", "Komplex 457", "Hohlstrasse 457, 8048 Zürich", "Kreis 9", 47.38744, 8.5, "Altstetten"],
      ["thrift", "Thrift Club Zürich", "Niederdorfstrasse 60, 8001 Zürich", "Kreis 1", 47.3735, 8.5445, "Central"],
      ["bogenf", "Bogen F", "Viaduktstrasse 97, 8005 Zürich", "Kreis 5", 47.38476, 8.52087, "Hardbrücke"],
      ["josefwiese", "Josefwiese", "Josefstrasse, 8005 Zürich", "Kreis 5", 47.3895, 8.5255, "Schiffbau"],
      ["gerold", "Frau Gerolds Garten", "Geroldstrasse 23, 8005 Zürich", "Kreis 5", 47.38528, 8.51927, "Hardbrücke"],
      ["dynamo", "Dynamo", "Wasserwerkstrasse 21, 8006 Zürich", "Kreis 6", 47.38333, 8.53938, "Stampfenbachplatz"],
      ["letzigrund", "Stadion Letzigrund", "Badenerstrasse 500, 8048 Zürich", "Kreis 9", 47.3828, 8.5045, "Letzigrund"],
      ["ramen", "Ramen Studio", "Josefstrasse 74, 8005 Zürich", "Kreis 5", 47.385, 8.53, "Limmatplatz"],
      ["plaza", "Plaza Klub", "Badenerstrasse 109, 8004 Zürich", "Kreis 4", 47.37412, 8.52464, "Kalkbreite"],
      ["kanzlei", "Kanzlei Club", "Kanzleistrasse 56, 8004 Zürich", "Kreis 4", 47.37551, 8.52581, "Helvetiaplatz"],
      ["zwz", "Zentralwäscherei", "Neue Hard 12, 8005 Zürich", "Kreis 5", 47.38706, 8.52034, "Hardturm"],
      ["viadukt", "Im Viadukt (Markthalle)", "Limmatstrasse 231, 8005 Zürich", "Kreis 5", 47.38783, 8.52653, "Viaduktstrasse"],
      ["helvetiaplatz", "Helvetiaplatz", "Helvetiaplatz, 8004 Zürich", "Kreis 4", 47.37636, 8.52536, "Helvetiaplatz"],
      ["exil", "Exil", "Hardstrasse 245, 8005 Zürich", "Kreis 5", 47.38822, 8.51946, "Hardbrücke"],
    ] as const
  ).map(([id, name, address, district, lat, lng, stop]) => [id, { id, name, address, district, lat, lng, stop }]),
);

const org = (name: string, de: string, en: string): Organizer => ({
  slug: slugify(name),
  name,
  about: l(de, en),
  website: null,
  instagram: null,
});

export const ORGANIZERS: Record<string, Organizer> = Object.fromEntries(
  [
    org("Limmat Runners Club", "Lockerer Running Club mit Abendläufen entlang der Limmat.", "Relaxed running club with evening runs along the Limmat."),
    org("Moods", "Konzerte von Soul bis Jazz im Schiffbau.", "Concerts from soul to jazz at Schiffbau."),
    org("Mood Collective", "Partyreihe für Minimal und Deep House.", "Party series for minimal and deep house."),
    org("Fjell Outdoor AG", "Outdoor- und Streetwear-Store aus Skandinavien.", "Outdoor and streetwear store from Scandinavia."),
    org("Büxe Crew", "Disco- und Italo-Partys auf Vinyl.", "Disco and Italo parties on vinyl."),
    org("Züri Trail Collective", "Trailläufe rund um Zürich.", "Trail runs around Zürich."),
    org("Bohne & Bögen GmbH", "Kleine Rösterei mit Café.", "Small roastery and café."),
    org("Good Noise Concerts", "Konzertveranstalter für Pop, Indie und Rap.", "Concert promoter for pop, indie and rap."),
    org("Hive Club", "Club für elektronische Musik in Zürich-West.", "Electronic music club in Zürich-West."),
    org("Rote Fabrik Konzerte", "Konzerte direkt am See.", "Concerts right by the lake."),
    org("Sneaker Lab Zürich", "Sneaker-Shop an der Langstrasse.", "Sneaker shop on Langstrasse."),
    org("Seefeld Run Club", "Morgenläufe am See für alle Levels.", "Morning runs by the lake for all levels."),
    org("Kauz Club", "Kleiner House-Club beim HB.", "Small house club near the main station."),
    org("Zürich Run Crew", "Long Runs und Bahntrainings.", "Long runs and track sessions."),
    org("Thrift Club Zürich", "Vintage-Streetwear aus den 90ern und 2000ern.", "Vintage streetwear from the 90s and 2000s."),
    org("Bogen F", "Konzertlokal unter dem Viadukt.", "Concert venue under the viaduct."),
    org("Kreis 5 Runners", "Läufe mit Brunch im Kreis 5.", "Runs with brunch in Kreis 5."),
    org("Frau Gerolds Garten", "Garten, Bar und Day Dances in Zürich-West.", "Garden, bar and day dances in Zürich-West."),
    org("Jugendkulturhaus Dynamo", "Konzerte und Kultur für junge Leute.", "Concerts and culture for young people."),
    org("Ramen Studio", "Hausgemachte Ramen im Kreis 5.", "House-made ramen in Kreis 5."),
    org("Smooth Nights Collective", "R&B-Partys in Zürich.", "R&B parties in Zürich."),
    org("Afro Vibes ZH", "Afrobeats- und Amapiano-Partys.", "Afrobeats and amapiano parties."),
    org("Smash Club", "Burger-Pop-ups an wechselnden Orten in Zürich.", "Burger pop-ups at changing spots in Zürich."),
    org("Night Kitchen ZH", "Street-Food-Nachtmärkte mit jungen Köchinnen und Köchen.", "Street food night markets with young chefs."),
    org("Vinyl & Vintage Collective", "Pop-up-Märkte für Platten, Vintage und lokale Labels.", "Pop-up markets for records, vintage and local labels."),
    org("Kreis Vier Supply", "Zürcher Streetwear-Label mit Pop-up-Drops.", "Zürich streetwear label with pop-up drops."),
    org("Throwback Events", "Hip-Hop- und R&B-Klassiker.", "Hip-hop and R&B classics."),
  ].map((o) => [o.name, o]),
);

const art = (name: string, genres: string[], origin: string, de: string, en: string): Artist => ({
  slug: slugify(name),
  name,
  genres,
  origin,
  bio: l(de, en),
  instagram: null,
  soundcloud: null,
  spotify: null,
});

export const ARTISTS: Record<string, Artist> = Object.fromEntries(
  [
    art("Tonio B.", ["Minimal"], "Zürich", "Resident in der Zukunft und bekannt für lange, hypnotische Sets.", "Resident at Zukunft, known for long hypnotic sets."),
    art("Selva", ["Deep House"], "Lugano / Zürich", "Warme, melodische Deep-House-Sets. Spielt oft Open Air.", "Warm, melodic deep house sets. Often plays open air."),
    art("Jules Amrein", ["Disco"], "Zürich", "Vinyl-Digger mit über 4000 Platten. Disco, Italo und Boogie.", "Vinyl digger with over 4,000 records. Disco, Italo and boogie."),
    art("Mira Kessler", ["Techno"], "Berlin / Zürich", "Treibender Techno, bekannt für lange Closing-Sets.", "Driving techno, known for long closing sets."),
    art("KOLA", ["Techno"], "Basel", "Live-Act mit Drum Machines und Synthesizern.", "Live act with drum machines and synths."),
    art("Fenna", ["House"], "Zürich", "Klassischer House mit Piano und Vocals. Resident im Kauz.", "Classic house with piano and vocals. Resident at Kauz."),
    art("Dario Lux", ["House", "Disco"], "Bern", "Disco House mit Funk-Einflüssen.", "Disco house with funk influences."),
    art("Kenji Mo", ["R&B"], "Zürich", "R&B-Spezialist, mischt 90er-Klassiker mit neuen Releases.", "R&B specialist mixing 90s classics with new releases."),
    art("Amara", ["R&B", "Hip-Hop"], "Winterthur", "Eine der gefragtesten R&B- und Hip-Hop-DJs der Deutschschweiz.", "One of the most booked R&B and hip-hop DJs in German-speaking Switzerland."),
    art("Cosmo Rae", ["Hip-Hop"], "Zürich", "Turntablism und Hip-Hop-Klassiker.", "Turntablism and hip-hop classics."),
    art("Lina Vee", ["Afrobeats", "Hip-Hop"], "Zürich", "Amapiano, Afro House und Hip-Hop, immer mit viel Energie.", "Amapiano, Afro house and hip-hop, always high energy."),
    art("Kofi Mensah", ["Afrobeats"], "Accra / Zürich", "Bringt Afrobeats und Highlife in Zürichs Clubs.", "Brings afrobeats and highlife to Zürich clubs."),
    art("Malu Okafor", ["Neo-Soul"], "Zürich", "Sängerin zwischen Neo-Soul und R&B.", "Singer between neo-soul and R&B."),
    art("Jonas Wyss", ["Neo-Soul"], "Zürich", "Keyboarder und Produzent.", "Keyboard player and producer."),
    art("Nightbloom", ["Lo-Fi"], "Zürich", "Lo-Fi-Band mit sanften Beats.", "Lo-fi band with soft beats."),
    art("Velvet Coast", ["Indie Pop"], "London", "Indie-Pop-Band mit grosser Live-Show.", "Indie pop band with a big live show."),
    art("Paper Lakes", ["Indie"], "Bern", "Indie-Band mit Gitarren und Synths.", "Indie band with guitars and synths."),
    art("Grünschnabel", ["Mundart-Rock"], "Luzern", "Mundart-Rock mit viel Energie.", "Swiss German rock with lots of energy."),
    art("Lumo", ["Rap"], "Zürich", "Zürcher Mundart-Rapper.", "Zürich rapper in Swiss German."),
    art("Nía Sol", ["R&B"], "Zürich", "R&B-Sängerin aus Zürich.", "R&B singer from Zürich."),
    art("Aster & Co", ["Dream Pop"], "Basel", "Dream-Pop-Trio.", "Dream pop trio."),
    art("Die Sihlratten", ["Punk"], "Zürich", "Punkband aus dem Kreis 4.", "Punk band from Kreis 4."),
    art("Kurzschluss", ["Hardcore"], "Winterthur", "Hardcore, kurz und laut.", "Hardcore, short and loud."),
  ].map((a) => [a.name, a]),
);

type Raw = {
  id: number;
  c: Category;
  d: number;
  s: string;
  e: string;
  t: L10n;
  v: string;
  o: string;
  pr: L10n;
  g?: string[];
  x: L10n;
  lineup?: [string, L10n][];
  det?: [L10n, L10n][];
};

const free = l("Gratis", "Free");
const freeEntry = l("Eintritt frei", "Free entry");

const RAW: Raw[] = [
  { id: 1, c: "run", d: 0, s: "18:45", e: "20:00", t: l("Limmat Night Run 8 km"), v: "landesmuseum", o: "Limmat Runners Club", pr: free,
    x: l("Lockere Abendrunde der Limmat entlang bis Wipkingen und zurück. Stirnlampe oder Reflexweste empfohlen.", "Easy evening run along the Limmat to Wipkingen and back. Head torch or reflective vest recommended."),
    det: [[l("Distanz", "Distance"), l("8 km")], [l("Pace"), l("5:30 /km")], [l("Gruppe", "Groups"), l("2 Pace-Gruppen", "2 pace groups")]] },
  { id: 2, c: "concert", d: 0, s: "20:30", e: "23:00", t: l("Neo-Soul Session: Malu & Band"), v: "moods", o: "Moods", pr: l("CHF 30"),
    x: l("Neo-Soul und R&B live mit Band. Stehkonzert, danach legt Kenji Mo auf.", "Neo-soul and R&B live with a band. Standing gig, then Kenji Mo DJs."),
    lineup: [["Malu Okafor", l("Vocals")], ["Jonas Wyss", l("Keys")], ["Nightbloom", l("Support")]] },
  { id: 3, c: "party", g: ["Minimal", "Deep House"], d: 0, s: "23:00", e: "04:00", t: l("Minimal Mood"), v: "zukunft", o: "Mood Collective", pr: l("CHF 15"),
    x: l("Kleiner Keller, grosser Sound. Minimal und Deep House bis in den frühen Morgen. Ab 18.", "Small basement, big sound. Minimal and deep house until early morning. 18+."),
    lineup: [["Tonio B.", l("Minimal")], ["Selva", l("Deep House")]] },
  { id: 4, c: "shop", d: 0, s: "17:00", e: "21:00", t: l("Grand Opening: Fjell Outdoor"), v: "fjell", o: "Fjell Outdoor AG", pr: freeEntry,
    x: l("Neuer Outdoor- und Streetwear-Store mit skandinavischen Marken. Drinks, DJ-Set und Verlosung eines Snowboard-Weekends in Laax.", "New outdoor and streetwear store with Scandinavian brands. Drinks, DJ set and a prize draw for a snowboard weekend in Laax."),
    det: [[l("Drinks"), l("ab 17:00", "from 17:00")], [l("DJ-Set", "DJ set"), l("Jules Amrein")], [l("Rabatt", "Discount"), l("20 % am Eröffnungsabend", "20 % on opening night")]] },
  { id: 5, c: "party", g: ["Disco"], d: 1, s: "22:00", e: "03:00", t: l("Disco Fieber"), v: "buexe", o: "Büxe Crew", pr: l("CHF 15"),
    x: l("Disco- und Italo-Classics auf Vinyl. Glitzer erwünscht.", "Disco and Italo classics on vinyl. Glitter welcome."),
    lineup: [["Jules Amrein", l("Disco, Italo")]] },
  { id: 6, c: "run", d: 1, s: "18:30", e: "20:15", t: l("Uetliberg Night Trail"), v: "triemli", o: "Züri Trail Collective", pr: free,
    x: l("Im Dunkeln hoch auf den Uetliberg und über den Grat zurück. Für geübte Läuferinnen und Läufer.", "Up the Uetliberg in the dark and back along the ridge. For experienced runners."),
    det: [[l("Distanz", "Distance"), l("10 km")], [l("Höhenmeter", "Elevation"), l("450 Hm", "450 m")], [l("Pflicht", "Required"), l("Stirnlampe", "Head torch")]] },
  { id: 7, c: "shop", d: 1, s: "07:30", e: "18:00", t: l("Neue Rösterei: Bohne & Bögen", "New roastery: Bohne & Bögen"), v: "viadukt21", o: "Bohne & Bögen GmbH", pr: l("Erster Kaffee gratis", "First coffee free"),
    x: l("Kleine Rösterei mit Café unter den Viaduktbögen, frisch geröstet vor Ort.", "Small roastery and café under the viaduct arches, roasted on site."),
    det: [[l("Angebot", "Offer"), l("Erster Kaffee gratis", "First coffee free")], [l("Workshop"), l("Latte Art 16:00", "Latte art 16:00")]] },
  { id: 8, c: "concert", d: 1, s: "20:00", e: "23:00", t: l("Velvet Coast: Tour 2026"), v: "hallenstadion", o: "Good Noise Concerts", pr: l("CHF 79–129"),
    x: l("Die Indie-Pop-Band kommt mit neuer Show und grosser Lichtinstallation nach Zürich.", "The indie pop band brings a new show and a big light installation to Zürich."),
    lineup: [["Velvet Coast", l("Headliner")], ["Paper Lakes", l("Support")]] },
  { id: 9, c: "party", g: ["Techno", "Deep House"], d: 2, s: "23:00", e: "07:00", t: l("Hive Nights: Deep Winter"), v: "hive", o: "Hive Club", pr: l("CHF 30"),
    x: l("Eine lange Nacht auf zwei Floors. Mira Kessler spielt ein 4-Stunden-Closing-Set.", "A long night on two floors. Mira Kessler plays a 4-hour closing set."),
    lineup: [["Mira Kessler", l("Techno")], ["Selva", l("Deep House")], ["KOLA", l("Live-Set", "Live set")]] },
  { id: 10, c: "concert", d: 2, s: "20:30", e: "23:30", t: l("Indie Night: Paper Lakes & Grünschnabel"), v: "rotefabrik", o: "Rote Fabrik Konzerte", pr: l("CHF 28"),
    x: l("Zwei Bands, ein Abend direkt am See.", "Two bands, one evening right by the lake."),
    lineup: [["Paper Lakes", l("Indie")], ["Grünschnabel", l("Mundart-Rock", "Swiss German rock")]] },
  { id: 11, c: "shop", d: 2, s: "16:00", e: "22:00", t: l("Sneaker Lab Opening"), v: "sneakerlab", o: "Sneaker Lab Zürich", pr: freeEntry,
    x: l("Neuer Sneaker-Shop an der Langstrasse. Limitierter Release, nur 120 Paare.", "New sneaker shop on Langstrasse. Limited release, only 120 pairs."),
    det: [[l("DJ-Set", "DJ set"), l("Tonio B.")], [l("Release"), l("Limitierte Zürich-Edition", "Limited Zürich edition")]] },
  { id: 12, c: "run", d: 2, s: "07:00", e: "08:00", t: l("Sunrise Lake Loop 5 km"), v: "utoquai", o: "Seefeld Run Club", pr: free,
    x: l("Kurze Runde am See zum Sonnenaufgang. Alle Levels willkommen.", "Short lakeside loop at sunrise. All levels welcome."),
    det: [[l("Distanz", "Distance"), l("5 km")], [l("Pace"), l("6:00 /km")], [l("Danach", "After"), l("Gipfeli & Kaffee", "Croissants & coffee")]] },
  { id: 13, c: "party", g: ["House", "Disco"], d: 3, s: "23:00", e: "06:00", t: l("Kauz: House Edition"), v: "kauz", o: "Kauz Club", pr: l("CHF 25"),
    x: l("Warme House-Grooves beim HB.", "Warm house grooves near the main station."),
    lineup: [["Fenna", l("House")], ["Dario Lux", l("Disco House")]] },
  { id: 14, c: "run", d: 3, s: "09:00", e: "11:00", t: l("Seeufer Long Run 18 km", "Lakeside Long Run 18 km"), v: "landiwiese", o: "Zürich Run Crew", pr: free,
    x: l("Langer Lauf am linken Seeufer bis Kilchberg und zurück.", "Long run along the west shore to Kilchberg and back."),
    det: [[l("Distanz", "Distance"), l("18 km")], [l("Pace"), l("5:15 /km")]] },
  { id: 15, c: "concert", d: 3, s: "20:00", e: "23:30", t: l("Lumo live: Mitternachtssonne Tour", "Lumo live: Midnight Sun Tour"), v: "komplex", o: "Good Noise Concerts", pr: l("CHF 39"),
    x: l("Der Zürcher Rapper stellt sein neues Album live vor.", "The Zürich rapper presents his new album live."),
    lineup: [["Lumo", l("Mundart-Rap", "Swiss German rap")], ["Nía Sol", l("Support")]] },
  { id: 16, c: "shop", d: 3, s: "12:00", e: "20:00", t: l("Thrift Club: Vintage Store Opening"), v: "thrift", o: "Thrift Club Zürich", pr: freeEntry,
    x: l("Neuer Second-Hand-Store mit Vintage-Streetwear aus den 90ern und 2000ern.", "New second-hand store with vintage streetwear from the 90s and 2000s."),
    det: [[l("Angebot", "Offer"), l("Fill-a-Bag für CHF 40", "Fill-a-bag for CHF 40")], [l("DJ-Set", "DJ set"), l("Lina Vee ab 16:00", "Lina Vee from 16:00")]] },
  { id: 17, c: "concert", d: 3, s: "21:00", e: "00:30", t: l("Lo-Fi Lights"), v: "bogenf", o: "Bogen F", pr: l("CHF 25"),
    x: l("Gemütlicher Konzertabend unter dem Viadukt.", "Cosy concert night under the viaduct."),
    lineup: [["Nightbloom", l("Lo-Fi")], ["Aster & Co", l("Dream Pop")]] },
  { id: 18, c: "run", d: 4, s: "10:00", e: "12:30", t: l("Run & Brunch"), v: "josefwiese", o: "Kreis 5 Runners", pr: l("CHF 25 inkl. Brunch", "CHF 25 incl. brunch"),
    x: l("Ruhiger Lauf, danach Brunch zusammen.", "Relaxed run, then brunch together."),
    det: [[l("Distanz", "Distance"), l("8 km")], [l("Pace"), l("gemütlich", "easy")]] },
  { id: 19, c: "party", g: ["Deep House", "Disco"], d: 4, s: "15:00", e: "22:00", t: l("Day Dance im Garten", "Day Dance in the Garden"), v: "gerold", o: "Frau Gerolds Garten", pr: freeEntry,
    x: l("Tanzen am Nachmittag im Winterzelt. Feuerschalen draussen.", "Afternoon dancing in the winter tent. Fire pits outside."),
    lineup: [["Selva", l("Deep House")], ["Jules Amrein", l("Disco")]] },
  { id: 20, c: "concert", d: 4, s: "16:00", e: "19:00", t: l("Punk Matinée"), v: "dynamo", o: "Jugendkulturhaus Dynamo", pr: l("CHF 15"),
    x: l("Laut, kurz, für alle ab 16.", "Loud, short, 16+."),
    lineup: [["Die Sihlratten", l("Punk")], ["Kurzschluss", l("Hardcore")]] },
  { id: 21, c: "run", d: 6, s: "19:00", e: "20:15", t: l("Intervall-Training Letzigrund", "Interval Training Letzigrund"), v: "letzigrund", o: "Zürich Run Crew", pr: free,
    x: l("Bahntraining für alle, die schneller werden wollen.", "Track session for anyone who wants to get faster."),
    det: [[l("Programm", "Workout"), l("6 × 1000 m")], [l("Pause", "Rest"), l("90 s")]] },
  { id: 22, c: "shop", d: 6, s: "11:30", e: "22:00", t: l("Ramen Studio: Eröffnung", "Ramen Studio: Opening"), v: "ramen", o: "Ramen Studio", pr: l("Erste 100 Bowls gratis", "First 100 bowls free"),
    x: l("Neues Ramen-Lokal mit hausgemachten Nudeln.", "New ramen place with house-made noodles."),
    det: [[l("Spezial", "Special"), l("Miso-Trüffel-Ramen", "Miso truffle ramen")]] },
  { id: 23, c: "party", g: ["R&B", "Hip-Hop"], d: 1, s: "23:00", e: "04:00", t: l("Smooth Nights: R&B Only"), v: "plaza", o: "Smooth Nights Collective", pr: l("CHF 20"),
    x: l("R&B von den 90ern bis heute, dazu ein paar Hip-Hop-Klassiker.", "R&B from the 90s until today, plus a few hip-hop classics."),
    lineup: [["Kenji Mo", l("R&B")], ["Amara", l("R&B, Hip-Hop")]] },
  { id: 24, c: "party", g: ["Afrobeats", "Hip-Hop"], d: 2, s: "22:30", e: "04:00", t: l("Afro Vibes Zürich"), v: "kanzlei", o: "Afro Vibes ZH", pr: l("CHF 20"),
    x: l("Afrobeats, Amapiano und Dancehall.", "Afrobeats, amapiano and dancehall."),
    lineup: [["Kofi Mensah", l("Afrobeats")], ["Lina Vee", l("Amapiano, Hip-Hop")]] },
  { id: 25, c: "party", g: ["Hip-Hop", "R&B"], d: 3, s: "23:00", e: "05:00", t: l("Throwback: Hip-Hop & R&B"), v: "exil", o: "Throwback Events", pr: l("CHF 25"),
    x: l("Nur Klassiker aus den 2000ern.", "Only classics from the 2000s."),
    lineup: [["Cosmo Rae", l("Hip-Hop")], ["Amara", l("R&B")], ["Lina Vee", l("Hip-Hop")]] },
  { id: 26, c: "party", g: ["Techno"], d: 5, s: "23:59", e: "08:00", t: l("Warehouse Techno"), v: "hive", o: "Hive Club", pr: l("CHF 25"),
    x: l("Harter, schneller Techno bis in den Morgen.", "Hard, fast techno until the morning."),
    lineup: [["KOLA", l("Live-Set", "Live set")], ["Mira Kessler", l("Techno")]] },
  { id: 27, c: "popup", d: 0, s: "18:00", e: "23:00", t: l("Smash Burger Pop-up"), v: "viadukt", o: "Smash Club", pr: l("Burger ab CHF 16", "Burgers from CHF 16"),
    x: l("Nur heute: Smash Burger, Loaded Fries und Craft Soda in der Markthalle. Solange der Vorrat reicht.", "Today only: smash burgers, loaded fries and craft soda in the market hall. While stocks last."),
    det: [[l("Spezial", "Special"), l("Double Smash mit Trüffel-Mayo", "Double smash with truffle mayo")], [l("Vegi"), l("Ja, Beyond-Patty", "Yes, Beyond patty")]] },
  { id: 28, c: "popup", d: 2, s: "17:00", e: "23:00", t: l("Night Kitchen: Street Food Market"), v: "zwz", o: "Night Kitchen ZH", pr: freeEntry,
    x: l("Zwölf Food-Stände von Bao bis Birria, dazu DJ-Sets und Drinks. Drinnen und beheizt.", "Twelve food stalls from bao to birria, plus DJ sets and drinks. Indoors and heated."),
    det: [[l("Stände", "Stalls"), l("12 Food-Stände", "12 food stalls")], [l("Musik", "Music"), l("DJ-Sets ab 19:00", "DJ sets from 19:00")]] },
  { id: 29, c: "popup", d: 3, s: "11:00", e: "18:00", t: l("Vinyl & Vintage Pop-up Market"), v: "helvetiaplatz", o: "Vinyl & Vintage Collective", pr: freeEntry,
    x: l("Platten, Vintage-Kleider und lokale Labels für einen Tag auf dem Helvetiaplatz. Mit Kaffee-Bike.", "Records, vintage clothes and local labels on Helvetiaplatz for one day. With a coffee bike."),
    det: [[l("Angebot", "Offer"), l("30 Stände", "30 stalls")], [l("Extra"), l("Kaffee-Bike", "Coffee bike")]] },
  { id: 30, c: "popup", d: 4, s: "12:00", e: "19:00", t: l("Pop-up Store: Kreis Vier Supply Drop"), v: "viadukt", o: "Kreis Vier Supply", pr: freeEntry,
    x: l("Das Zürcher Streetwear-Label zeigt seine neue Winterkollektion nur an diesem Wochenende im Viadukt. Mit Siebdruck vor Ort.", "The Zürich streetwear label shows its new winter collection in the Viadukt this weekend only. With on-site screen printing."),
    det: [[l("Drop"), l("Winterkollektion", "Winter collection")], [l("Extra"), l("Live-Siebdruck", "Live screen printing")]] },
];

const SAMPLE_AGES: Record<Category, [number, number][]> = {
  party: [[19, 26], [22, 30]],
  run: [[24, 35], [20, 30]],
  shop: [[18, 30], [22, 35]],
  popup: [[20, 32], [24, 35]],
  concert: [[20, 30], [25, 35]],
};

export function seedEvents(): EventItem[] {
  return RAW.map((r) => {
    const startsAt = zurichISO(r.d, r.s);
    const endsAt = zurichISO(r.e < r.s ? r.d + 1 : r.d, r.e);
    return {
      id: String(r.id),
      category: r.c,
      title: r.t,
      description: r.x,
      startsAt,
      endsAt,
      venue: VENUES[r.v],
      organizer: ORGANIZERS[r.o],
      price: r.pr,
      isFree: !r.pr.de.startsWith("CHF"),
      genres: r.g ?? [],
      details: (r.det ?? []).map(([label, value]) => ({ label, value })),
      lineup: (r.lineup ?? []).map(([name, role]) => ({ artist: ARTISTS[name], role })),
      ticketUrl: null,
      going: ((r.id * 53) % 140) + (r.c === "party" ? 90 : r.c === "concert" ? 60 : r.c === "run" ? 8 : 25),
      saves: (r.id * 31) % 60,
      // Beispiel-Einschätzung (erfunden, wie die Events selbst)
      crowd: (((r.id * 7) % 4) + 1) as 1 | 2 | 3 | 4,
      ageFrom: SAMPLE_AGES[r.c][r.id % 2][0],
      ageTo: SAMPLE_AGES[r.c][r.id % 2][1],
      minAge: r.c === "party" ? (r.id % 3 === 0 ? 20 : 18) : null,
    };
  });
}
