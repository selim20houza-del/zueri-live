import { zurichDay } from "./time";
import type { EventItem } from "./types";

/** Bis zu drei andere Events, die passen: gleicher Veranstalter, gleiche Acts, gleiche Kategorie, ähnlicher Tag */
export function relatedEvents(e: EventItem, all: EventItem[], now: number = Date.now()): EventItem[] {
  const day = zurichDay(new Date(e.startsAt));
  const acts = new Set(e.lineup.map((l) => l.artist.slug));
  const score = (x: EventItem) =>
    (x.organizer.slug === e.organizer.slug ? 4 : 0) +
    (x.lineup.some((l) => acts.has(l.artist.slug)) ? 4 : 0) +
    (x.category === e.category ? 3 : 0) +
    (zurichDay(new Date(x.startsAt)) === day ? 3 : 0) +
    (x.genres.some((g) => e.genres.includes(g)) ? 2 : 0);
  return all
    .filter((x) => x.id !== e.id && !x.cancelled && Date.parse(x.endsAt) > now)
    .map((x) => ({ x, s: score(x) }))
    .filter(({ s }) => s >= 3)
    .sort((a, b) => b.s - a.s || a.x.startsAt.localeCompare(b.x.startsAt))
    .slice(0, 3)
    .map(({ x }) => x);
}
