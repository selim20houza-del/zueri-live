import { tl } from "./i18n";
import type { EventItem, Lang } from "./types";

/** Zeit im Kalender-Format (UTC): 20261219T220000Z */
const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Text für .ics-Dateien: Sonderzeichen maskieren */
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Lange Zeilen nach höchstens 73 Bytes umbrechen (Vorgabe des Kalender-Formats, Umlaute zählen doppelt) */
const fold = (line: string) => {
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length;
    if (bytes + n > 73) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += n;
  }
  out.push(cur);
  return out.join("\r\n");
};

const where = (e: EventItem) => `${e.venue.name}, ${e.venue.address}`;
const about = (e: EventItem, lang: Lang, url: string) => {
  const desc = tl(e.description, lang).trim();
  return `${desc ? desc + "\n\n" : ""}${url}`;
};

/** Kalender-Datei (.ics) für iPhone, Mac, Outlook und andere Kalender-Apps */
export function icsFor(e: EventItem, lang: Lang, url: string) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Place to be//Zuerich//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.id}@place-to-be`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(e.startsAt)}`,
    `DTEND:${stamp(e.endsAt)}`,
    `SUMMARY:${esc(tl(e.title, lang))}`,
    `LOCATION:${esc(where(e))}`,
    `GEO:${e.venue.lat};${e.venue.lng}`,
    `DESCRIPTION:${esc(about(e, lang, url))}`,
    `URL:${url}`,
    e.cancelled ? "STATUS:CANCELLED" : "STATUS:CONFIRMED",
    // Erinnerung 2 Stunden vorher
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(tl(e.title, lang))}`,
    "TRIGGER:-PT2H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Link, der das Event direkt im Google Kalender öffnet */
export function googleCalUrl(e: EventItem, lang: Lang, url: string) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: tl(e.title, lang),
    dates: `${stamp(e.startsAt)}/${stamp(e.endsAt)}`,
    details: about(e, lang, url),
    location: where(e),
    ctz: "Europe/Zurich",
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
