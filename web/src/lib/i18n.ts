import type { Category, L10n, Lang } from "./types";

const de = {
  tagline: "Alles, was in der Stadt läuft",
  search: "Suche nach Event, DJ, Club, Quartier…",
  fy: "Für dich", all: "Alle", night: "Heute Nacht", today: "Heute", tom: "Morgen", we: "Wochenende", fav: "Gemerkt", free: "Gratis",
  genre: "Musikrichtung", events: "Events", event1: "1 Event", reset: "Filter zurücksetzen", editPrefs: "Interessen ändern",
  until: "bis", uhr: " Uhr", djs: "DJs: ", going: "gehen hin", youGo: "Du gehst hin", youFollow: "Du folgst",
  emptyT: "Keine Events gefunden", empty: "Versuch einen anderen Tag oder entferne Filter.",
  favEmptyT: "Noch nichts gemerkt", favEmpty: "Tippe auf das Herz bei einem Event, dann erscheint es hier.",
  list: "Liste", map: "Karte", details: "Details ansehen", close: "Schliessen", back: "Zurück",
  tickets: "Tickets beim Veranstalter", noSignup: "Keine Anmeldung nötig", buy: "Tickets",
  sDJ: "DJs", sLine: "Line-up", sRun: "Lauf-Infos", sShop: "Was dich erwartet", organizer: "Veranstalter", place: "Ort",
  save: "Merken", saved: "Gemerkt", route: "Route", goQ: "Ich gehe hin", imGoing: "Du gehst hin", beOne: "Sag deinen Freunden, dass du kommst.",
  waTxt: "Kommst du mit?", homeT: "Heimweg", stop: "Nächste Haltestelle",
  nightWe: "In dieser Nacht fährt das ZVV-Nachtnetz: Nachtbusse und Nacht-S-Bahnen bringen dich nach Hause.",
  nightWk: "Unter der Woche gibt es kein Nachtnetz. Die letzten Trams fahren um ca. 00:30, plane deinen Heimweg.",
  conn: "Verbindung suchen", follow: "+ Folgen", following: "Du folgst", upcoming: "Nächste Events", none: "Keine weiteren Events geplant.",
  dj: "DJ", artist: "Act", from: "Aus", website: "Webseite",
  obT: "Was magst du?", obS: "Wähl aus, was dich interessiert. Wir zeigen dir dann zuerst die passenden Events.", obCat: "Kategorien",
  obGen: "Musik bei Partys", obGo: "Los geht’s", obSkip: "Überspringen",
  obAge: "Wie alt bist du?", obAgeS: "Damit wir dir Events mit Leuten in deinem Alter zeigen. Bleibt auf deinem Gerät bzw. in deinem Profil.",
  hotRank: "Hot", hotT: "Hot-Ranking", rankBy: "Nach Hot sortiert",
  hotL: ["Entspannt", "Warm", "Hot", "Sehr hot"],
  crowdL: ["", "Wenig Leute", "Gut besucht", "Voll", "Sehr voll"],
  crowdS: ["", "Eher ruhig, viel Platz", "Angenehm voll", "Es wird voll, früh kommen lohnt sich", "Rappelvoll, Tickets früh sichern"],
  yrs: "J.", ageCrowd: "Publikum meist", years: "Jahre", entry: "Einlass ab",
  fitGood: "Passt zu dir", fitOk: "Passt ungefähr zu deinem Alter", fitNo: "Für dich noch zu jung",
  fitOlder: "Eher älteres Publikum", fitYounger: "Eher jüngeres Publikum",
  hotWhy: "Einschätzung von Place to be, dazu zählt, wie viele hingehen oder das Event gemerkt haben.",
  noCrowd: "Noch keine Einschätzung",
  pullL: ["", "Kleines Label", "", "Label zieht gut", "Label zieht immer: sicher voll"],
  login: "Anmelden", logout: "Abmelden", submit: "Event einreichen", admin: "Admin",
  sample: "Beispieldaten: Events, DJs und Veranstalter sind erfunden, die Orte sind echte Zürcher Locations.",
  boundary: "Stadtgrenze",
  cat: { party: "Party", run: "Running", shop: "Neueröffnung", popup: "Pop-ups", concert: "Konzert" } as Record<Category, string>,
};

const en: typeof de = {
  tagline: "Everything happening in the city",
  search: "Search event, DJ, club, district…",
  fy: "For you", all: "All", night: "Tonight", today: "Today", tom: "Tomorrow", we: "Weekend", fav: "Saved", free: "Free",
  genre: "Music genre", events: "events", event1: "1 event", reset: "Reset filters", editPrefs: "Edit interests",
  until: "to", uhr: "", djs: "DJs: ", going: "going", youGo: "You’re going", youFollow: "You follow",
  emptyT: "No events found", empty: "Try another day or remove filters.",
  favEmptyT: "Nothing saved yet", favEmpty: "Tap the heart on an event and it shows up here.",
  list: "List", map: "Map", details: "View details", close: "Close", back: "Back",
  tickets: "Tickets from the organizer", noSignup: "No sign-up needed", buy: "Tickets",
  sDJ: "DJs", sLine: "Line-up", sRun: "Run details", sShop: "What to expect", organizer: "Organizer", place: "Location",
  save: "Save", saved: "Saved", route: "Directions", goQ: "I’m going", imGoing: "You’re going", beOne: "Let your friends know you’re coming.",
  waTxt: "Want to come?", homeT: "Getting home", stop: "Nearest stop",
  nightWe: "The ZVV night network runs tonight: night buses and night S-Bahn trains get you home.",
  nightWk: "No night network on weeknights. Last trams run around 00:30, so plan your way home.",
  conn: "Find connection", follow: "+ Follow", following: "Following", upcoming: "Upcoming events", none: "No more events planned.",
  dj: "DJ", artist: "Act", from: "From", website: "Website",
  obT: "What are you into?", obS: "Pick what interests you and we’ll show matching events first.", obCat: "Categories",
  obGen: "Music at parties", obGo: "Let’s go", obSkip: "Skip",
  obAge: "How old are you?", obAgeS: "So we can show you events with people your age. Stays on your device or in your profile.",
  hotRank: "Hot", hotT: "Hot ranking", rankBy: "Sorted by hot",
  hotL: ["Chilled", "Warm", "Hot", "Very hot"],
  crowdL: ["", "Few people", "Well attended", "Packed", "Very packed"],
  crowdS: ["", "Quiet, lots of space", "Nicely busy", "It’ll get full, come early", "Rammed, get tickets early"],
  yrs: "yrs", ageCrowd: "Crowd mostly", years: "years", entry: "Entry from",
  fitGood: "Fits you", fitOk: "Roughly your age", fitNo: "Too young for you",
  fitOlder: "Older crowd", fitYounger: "Younger crowd",
  hotWhy: "Place to be’s estimate, plus how many people are going or saved the event.",
  noCrowd: "No estimate yet",
  pullL: ["", "Small label", "", "Label draws a crowd", "Label always packs it"],
  login: "Log in", logout: "Log out", submit: "Submit event", admin: "Admin",
  sample: "Sample data: events, DJs and organizers are made up, the venues are real places in Zürich.",
  boundary: "City boundary",
  cat: { party: "Party", run: "Running", shop: "New opening", popup: "Pop-ups", concert: "Concert" },
};

export const DICT = { de, en };
export type Dict = typeof de;
export const dict = (lang: Lang): Dict => DICT[lang];
export const tl = (v: L10n, lang: Lang) => v[lang] || v.de;

export const CAT_COLOR: Record<Category, string> = {
  party: "#ff2e93",
  run: "#2ee6a6",
  shop: "#ff8a1f",
  popup: "#22d3ff",
  concert: "#a66bff",
};
export const ACCENT = "#d4ff3a";
export const HOT = "#ff4d2e";
