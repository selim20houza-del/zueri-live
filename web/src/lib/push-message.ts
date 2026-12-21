import { dateShort, timeOf } from "./time";
import type { Lang } from "./types";

export type PushHit = { id: string; title_de: string; title_en: string; starts_at: string; venue: string; who: string };
/** Text der Benachrichtigung: ein Event einzeln, mehrere zusammengefasst */
export function pushMessage(lang: Lang, total: number, events: PushHit[]) {
  const de = lang === "de";
  const title = (e: PushHit) => (de ? e.title_de : e.title_en || e.title_de);
  if (total === 1) {
    const e = events[0];
    return {
      title: (de ? "Neu: " : "New: ") + e.who,
      body: `${title(e)} · ${dateShort(e.starts_at, lang)} · ${e.venue}`,
      url: `/events/${e.id}`,
      tag: `event-${e.id}`,
    };
  }
  const list = events.slice(0, 3).map((e) => `${e.who}: ${title(e)}`).join("\n");
  return {
    title: de ? `${total} neue Events von Leuten, denen du folgst` : `${total} new events from people you follow`,
    body: total > 3 ? list + (de ? `\n… und ${total - 3} weitere` : `\n… and ${total - 3} more`) : list,
    url: "/",
    tag: "new-events",
  };
}

/** Erinnerung am Morgen des Event-Tags (gemerkt oder «Ich gehe hin») */
export function remindMessage(lang: Lang, total: number, events: PushHit[]) {
  const de = lang === "de";
  const title = (e: PushHit) => (de ? e.title_de : e.title_en || e.title_de);
  const line = (e: PushHit) => `${title(e)} · ${timeOf(e.starts_at)}${de ? " Uhr" : ""} · ${e.venue}`;
  if (total === 1) {
    return { title: de ? "Heute steht an" : "Today", body: line(events[0]), url: `/events/${events[0].id}`, tag: `remind-${events[0].id}` };
  }
  return {
    title: de ? `Heute: ${total} Events auf deiner Liste` : `Today: ${total} events on your list`,
    body: events.slice(0, 3).map(line).join("\n") + (total > 3 ? (de ? `\n… und ${total - 3} weitere` : `\n… and ${total - 3} more`) : ""),
    url: "/entdecken?tag=fav",
    tag: "remind-today",
  };
}

export type TippHit = { id: string; title: string; day: string; venue: string };
/** Wochen-Tipp am Donnerstag: die heissesten Partys fürs Wochenende */
export function tippMessage(lang: Lang, hits: TippHit[]) {
  const de = lang === "de";
  return {
    title: de ? `🔥 Wochen-Tipp: die ${hits.length} heissesten Partys` : `🔥 Weekly tip: the ${hits.length} hottest parties`,
    body: hits.slice(0, 3).map((h, i) => `${i + 1}. ${h.title} · ${h.day} · ${h.venue}`).join("\n") + (hits.length > 3 ? (de ? `\n… und ${hits.length - 3} weitere` : `\n… and ${hits.length - 3} more`) : ""),
    url: "/wochen-tipp",
    tag: "wochen-tipp",
  };
}
