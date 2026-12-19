import { getEvent } from "@/lib/data";
import { icsFor } from "@/lib/calendar";
import { getLang } from "@/lib/lang";

/** «In Kalender speichern»: Kalender-Datei (.ics) zum Event, öffnet auf dem iPhone direkt den Kalender */
export async function GET(request: Request, ctx: RouteContext<"/events/[id]/kalender">) {
  const { id } = await ctx.params;
  const e = await getEvent(id);
  if (!e) return new Response("Not found", { status: 404 });
  const lang = await getLang();
  const url = new URL(`/events/${encodeURIComponent(e.id)}`, request.url).href;
  const file = e.id.replace(/[^a-zA-Z0-9-]/g, "").slice(0, 60) || "event";
  return new Response(icsFor(e, lang, url), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="${file}.ics"`,
      "Cache-Control": "private, max-age=300",
    },
  });
}
