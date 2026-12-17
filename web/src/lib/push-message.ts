import { dateShort } from "./time";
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
