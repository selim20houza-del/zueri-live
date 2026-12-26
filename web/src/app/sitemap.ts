import type { MetadataRoute } from "next";
import { getEventsAhead } from "@/lib/data";
import { SITE_URL } from "@/lib/site";
import { hasSupabase } from "@/lib/supabase/env";

// Bei jeder Anfrage neu, damit neue Events gleich drin sind (die Events selbst sind 60 Sek. zwischengespeichert)
export const dynamic = "force-dynamic";

/** Alle Seiten, die Google kennen soll: feste Seiten, kommende Events und die Profile, die darin vorkommen */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["", "/entdecken", "/kalender", "/wochen-tipp", "/submit", "/veranstalter", "/impressum", "/datenschutz", "/nutzungsbedingungen"];
  // Beispieldaten nie bei Google melden
  const events = hasSupabase ? (await getEventsAhead()).filter((e) => !e.cancelled) : [];
  const artists = new Set(events.flatMap((e) => e.lineup.map((l) => l.artist.slug)));
  const organizers = new Set(events.map((e) => e.organizer.slug));
  const url = (path: string) => ({ url: SITE_URL + path });
  return [
    ...pages.map(url),
    ...events.map((e) => url(`/events/${encodeURIComponent(e.id)}`)),
    ...[...artists].map((s) => url(`/artists/${encodeURIComponent(s)}`)),
    ...[...organizers].map((s) => url(`/organizers/${encodeURIComponent(s)}`)),
  ];
}
