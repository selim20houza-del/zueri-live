export type Lang = "de" | "en";
export type L10n = { de: string; en: string };
export type TicketStatus = "on_sale" | "selling_fast" | "few_left" | "sold_out" | "door_only";
export type Category = "party" | "run" | "shop" | "popup" | "concert";

export const CATEGORIES: Category[] = ["party", "run", "shop", "popup", "concert"];
export const GENRES = ["House", "Deep House", "Techno", "Minimal", "Disco", "R&B", "Hip-Hop", "Afrobeats"];

export type Venue = {
  id: string;
  name: string;
  address: string;
  district: string;
  lat: number;
  lng: number;
  stop?: string | null;
};

export type Organizer = {
  slug: string;
  name: string;
  about: L10n;
  website?: string | null;
  instagram?: string | null;
  /** Zugkraft des Labels: 1 klein, 2 normal, 3 zieht gut, 4 sicher voll, 5 Kult (z. B. Warehouse, Sanapa) */
  pull?: number | null;
};

export type Artist = {
  slug: string;
  name: string;
  genres: string[];
  origin?: string | null;
  bio: L10n;
  instagram?: string | null;
  soundcloud?: string | null;
  spotify?: string | null;
  /** Zugkraft des DJs / Acts: 1 klein, 2 normal, 3 zieht gut, 4 sicher voll */
  pull?: number | null;
};

export type EventItem = {
  id: string;
  category: Category;
  title: L10n;
  description: L10n;
  startsAt: string;
  endsAt: string;
  venue: Venue;
  organizer: Organizer;
  price: L10n;
  isFree: boolean;
  genres: string[];
  details: { label: L10n; value: L10n }[];
  lineup: { artist: Artist; role: L10n }[];
  ticketUrl?: string | null;
  going: number;
  /** Wie oft gemerkt (Herz) */
  saves: number;
  /** Erwarteter Andrang: 1 wenig Leute, 2 gut besucht, 3 voll, 4 sehr voll */
  crowd: 1 | 2 | 3 | 4 | null;
  /** Typisches Publikum, z. B. 20 bis 28 Jahre */
  ageFrom: number | null;
  ageTo: number | null;
  /** Einlass ab (Jahre) */
  minAge: number | null;
  /** Wie voll es wirklich war (1 bis 4), nach dem Event nachgetragen */
  crowdActual?: number | null;
  /** Ticketverkauf laut Agent «Tickets & Marketing» */
  ticketStatus?: TicketStatus | null;
  /** Stärke des Marketings: 1 kaum beworben bis 4 riesig */
  buzz?: number | null;
  /** Abgesagt (täglicher Kurz-Check) */
  cancelled?: boolean;
  /** Hinweis auf eine Änderung, z. B. «Neu ab 23:00» */
  changeNote?: string | null;
  /** Zuletzt an der Quelle geprüft */
  checkedAt?: string | null;
  /** Offizielles Flyer-Bild (https), wird direkt von der Quelle geladen */
  flyerUrl?: string | null;
  /** Seite, auf der der Flyer veröffentlicht ist (als Quelle angezeigt) */
  flyerSource?: string | null;
};

/**
 * Nur was Startseite, Liste, Karte und Kalender brauchen. Diese Seiten schicken alle Events auf einmal
 * ans Handy; Beschreibung, DJ-Biografien usw. gibt es erst auf der Event-Seite.
 */
export type EventCard = Omit<EventItem, "description" | "price" | "ticketUrl" | "flyerSource" | "checkedAt" | "venue" | "organizer" | "lineup"> & {
  venue: Omit<Venue, "stop">;
  organizer: Pick<Organizer, "slug" | "name" | "pull">;
  lineup: { artist: Pick<Artist, "slug" | "name" | "pull"> }[];
};
