import { tl } from "./i18n";
import { SITE_URL } from "./site";
import type { EventItem, Lang } from "./types";

/**
 * Event-Angaben im Format von schema.org, damit Google das Event mit Datum und Ort zeigen kann.
 * Nur Angaben, die wir wirklich haben: Preis nur bei Gratis-Events, sonst steht er als freier Text da.
 */
export function eventLd(e: EventItem, lang: Lang): string {
  const url = `${SITE_URL}/events/${encodeURIComponent(e.id)}`;
  // «Musikstrasse 1, 8005 Zürich» in Strasse und Postleitzahl trennen
  const zip = /^(.*?),?\s*(\d{4})\s+(.+)$/.exec(e.venue.address);
  const ld = {
    "@context": "https://schema.org",
    "@type": e.category === "concert" ? "MusicEvent" : e.category === "party" ? "DanceEvent" : "Event",
    name: tl(e.title, lang),
    description: tl(e.description, lang) || undefined,
    startDate: e.startsAt,
    endDate: e.endsAt,
    eventStatus: `https://schema.org/${e.cancelled ? "EventCancelled" : "EventScheduled"}`,
    eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    url,
    image: [e.flyerUrl || `${url}/bild`],
    location: {
      "@type": "Place",
      name: e.venue.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: zip ? zip[1] : e.venue.address,
        postalCode: zip?.[2],
        addressLocality: zip ? zip[3] : "Zürich",
        addressCountry: "CH",
      },
      geo: { "@type": "GeoCoordinates", latitude: e.venue.lat, longitude: e.venue.lng },
    },
    organizer: { "@type": "Organization", name: e.organizer.name, url: `${SITE_URL}/organizers/${encodeURIComponent(e.organizer.slug)}` },
    performer: e.lineup.length ? e.lineup.map((l) => ({ "@type": "PerformingGroup", name: l.artist.name })) : undefined,
    isAccessibleForFree: e.isFree || undefined,
    offers: e.isFree
      ? { "@type": "Offer", price: 0, priceCurrency: "CHF", url: e.ticketUrl || url, availability: "https://schema.org/InStock" }
      : undefined,
  };
  // «<» maskieren, sonst könnte ein Titel mit «</script>» aus dem Block ausbrechen
  return JSON.stringify(ld).replace(/</g, "\\u003c");
}
