import "server-only";
import { seedEvents } from "./seed";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { hasSupabase } from "./supabase/env";
import { supabasePublic } from "./supabase/server";
import type { Artist, EventCard, EventItem, Organizer, Venue } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */
const mapVenue = (v: any): Venue => ({ id: v.id, name: v.name, address: v.address, district: v.district, lat: v.lat, lng: v.lng, stop: v.stop });
const mapOrg = (o: any): Organizer => ({
  slug: o.slug, name: o.name, about: { de: o.about_de, en: o.about_en }, website: o.website, instagram: o.instagram, pull: o.pull ?? null,
});
const mapArtist = (a: any): Artist => ({
  slug: a.slug, name: a.name, genres: a.genres ?? [], origin: a.origin, bio: { de: a.bio_de, en: a.bio_en },
  instagram: a.instagram, soundcloud: a.soundcloud, spotify: a.spotify, pull: a.pull ?? null,
});
const mapEvent = (e: any, going: Map<string, number>): EventItem => ({
  id: e.id,
  category: e.category,
  title: { de: e.title_de, en: e.title_en || e.title_de },
  description: { de: e.desc_de, en: e.desc_en || e.desc_de },
  startsAt: e.starts_at,
  endsAt: e.ends_at,
  venue: mapVenue(e.venue),
  organizer: mapOrg(e.organizer),
  price: { de: e.price_de, en: e.price_en || e.price_de },
  isFree: e.is_free,
  genres: e.genres ?? [],
  details: e.details ?? [],
  lineup: (e.lineup ?? [])
    .sort((a: any, b: any) => a.position - b.position)
    .map((l: any) => ({ artist: mapArtist(l.artist), role: { de: l.role_de, en: l.role_en || l.role_de } })),
  ticketUrl: e.ticket_url,
  going: going.get(e.id) ?? e.going_base ?? 0,
  saves: e.saves_count ?? 0,
  crowd: e.crowd ?? null,
  ageFrom: e.age_from ?? null,
  ageTo: e.age_to ?? null,
  crowdActual: e.crowd_actual ?? null,
  ticketStatus: e.ticket_status ?? null,
  buzz: e.buzz ?? null,
  cancelled: e.cancelled ?? false,
  changeNote: e.change_note ?? null,
  checkedAt: e.checked_at ?? null,
  flyerUrl: e.flyer_url ?? null,
  flyerSource: e.flyer_source ?? null,
  minAge: e.min_age ?? minAgeFromDetails(e.details ?? []),
});

/** Falls kein Einlassalter gesetzt ist: aus Angaben wie "Alter: ab 18" lesen */
const minAgeFromDetails = (details: any[]): number | null => {
  for (const d of details) {
    const m = /ab\s*(1[6-9]|2[0-5])\b/i.exec(`${d?.label?.de ?? ""} ${d?.value?.de ?? ""}`);
    if (m && /alter|einlass|age/i.test(d?.label?.de ?? "")) return Number(m[1]);
  }
  return null;
};

const SELECT = "*, venue:venues(*), organizer:organizers(*), lineup:event_artists(role_de, role_en, position, artist:artists(*))";

type Sb = NonNullable<ReturnType<typeof supabasePublic>>;

async function goingMap(sb: Sb, ids: string[]) {
  const m = new Map<string, number>();
  if (!ids.length) return m;
  const { data } = await sb.from("event_going").select("*").in("event_id", ids);
  for (const r of data ?? []) m.set(r.event_id, r.going);
  return m;
}

/**
 * Die Events sind für alle gleich, deshalb werden sie kurz zwischengespeichert (60 Sek.):
 * Die Seite muss nicht bei jedem Aufruf auf die Datenbank warten. Änderungen im Admin-Bereich
 * leeren den Zwischenspeicher sofort (updateTag("events") in admin/actions.ts).
 */
const REVALIDATE = 60;

const loadEvents = unstable_cache(
  async (): Promise<EventItem[]> => {
    const sb = supabasePublic()!;
    const now = new Date();
    const until = new Date(now.getTime() + 30 * 86400000);
    const { data, error } = await sb
      .from("events")
      .select(SELECT)
      .eq("status", "published")
      .gte("ends_at", now.toISOString())
      .lte("starts_at", until.toISOString())
      .order("starts_at");
    if (error) throw error;
    const going = await goingMap(sb, (data ?? []).map((e) => e.id));
    return (data ?? []).map((e) => mapEvent(e, going));
  },
  ["events-30d"],
  { revalidate: REVALIDATE, tags: ["events"] },
);

const loadEvent = unstable_cache(
  async (id: string): Promise<EventItem | null> => {
    const sb = supabasePublic()!;
    const { data } = await sb.from("events").select(SELECT).eq("id", id).maybeSingle();
    if (!data) return null;
    return mapEvent(data, await goingMap(sb, [id]));
  },
  ["event"],
  { revalidate: REVALIDATE, tags: ["events"] },
);

/** Für den Kalender: veröffentlichte Events der nächsten 3 Monate (ohne abgesagte nicht gefiltert) */
const loadAhead = unstable_cache(
  async (): Promise<EventItem[]> => {
    const sb = supabasePublic()!;
    const now = new Date();
    const until = new Date(now.getTime() + 92 * 86400000);
    const { data, error } = await sb
      .from("events")
      .select(SELECT)
      .eq("status", "published")
      .gte("ends_at", now.toISOString())
      .lte("starts_at", until.toISOString())
      .order("starts_at");
    if (error) throw error;
    const going = await goingMap(sb, (data ?? []).map((e) => e.id));
    return (data ?? []).map((e) => mapEvent(e, going));
  },
  ["events-92d"],
  { revalidate: REVALIDATE, tags: ["events"] },
);

export const getEventsAhead = cache(async (): Promise<EventItem[]> => (hasSupabase ? loadAhead() : seedEvents()));

/** Alle veröffentlichten Events der nächsten 30 Tage */
export const getEvents = cache(async (): Promise<EventItem[]> => (hasSupabase ? loadEvents() : seedEvents()));

export const getEvent = cache(async (id: string): Promise<EventItem | null> =>
  hasSupabase ? loadEvent(id) : (seedEvents().find((e) => e.id === id) ?? null),
);

const loadRow = unstable_cache(
  async (table: "artists" | "organizers", slug: string) => {
    const { data } = await supabasePublic()!.from(table).select("*").eq("slug", slug).maybeSingle();
    return data;
  },
  ["row"],
  { revalidate: REVALIDATE, tags: ["events"] },
);

export async function getArtist(slug: string): Promise<{ artist: Artist; events: EventItem[] } | null> {
  const [events, row] = await Promise.all([getEvents(), hasSupabase ? loadRow("artists", slug) : null]);
  let artist: Artist | null = null;
  if (hasSupabase) {
    artist = row ? mapArtist(row) : null;
  } else {
    artist = events.flatMap((e) => e.lineup.map((l) => l.artist)).find((a) => a.slug === slug) ?? null;
  }
  if (!artist) return null;
  return { artist, events: events.filter((e) => e.lineup.some((l) => l.artist.slug === slug)) };
}

export async function getOrganizer(slug: string): Promise<{ organizer: Organizer; events: EventItem[] } | null> {
  const [events, row] = await Promise.all([getEvents(), hasSupabase ? loadRow("organizers", slug) : null]);
  let organizer: Organizer | null = null;
  if (hasSupabase) {
    organizer = row ? mapOrg(row) : null;
  } else {
    organizer = events.map((e) => e.organizer).find((o) => o.slug === slug) ?? null;
  }
  if (!organizer) return null;
  return { organizer, events: events.filter((e) => e.organizer.slug === slug) };
}

/** Macht aus einem Event die schlanke Version für Startseite, Liste, Karte und Kalender (siehe EventCard) */
export function toCard(e: EventItem): EventCard {
  const { id, category, title, startsAt, endsAt, isFree, genres, going, saves, crowd, crowdActual, ageFrom, ageTo, minAge, ticketStatus, buzz, cancelled, changeNote, flyerUrl } = e;
  const { id: venueId, name, address, district, lat, lng } = e.venue;
  return {
    id, category, title, startsAt, endsAt, isFree, genres, going, saves, crowd, crowdActual, ageFrom, ageTo, minAge, ticketStatus, buzz, cancelled, changeNote, flyerUrl,
    venue: { id: venueId, name, address, district, lat, lng },
    organizer: { slug: e.organizer.slug, name: e.organizer.name, pull: e.organizer.pull },
    lineup: e.lineup.map(({ artist: a }) => ({ artist: { slug: a.slug, name: a.name, pull: a.pull } })),
    // Die Liste zeigt höchstens zwei Angaben, bei Partys und Konzerten stattdessen das Line-up
    details: category === "party" || category === "concert" ? [] : e.details.slice(0, 2),
  };
}
