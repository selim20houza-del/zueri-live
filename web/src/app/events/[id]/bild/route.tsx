import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getEvent } from "@/lib/data";
import { CAT_COLOR, dict, tl } from "@/lib/i18n";
import { dateNoToday, timeOf } from "@/lib/time";

const font = (n: string) => readFile(join(process.cwd(), "src/assets/og", `space-grotesk-${n}.ttf`));
let fonts: Promise<Buffer[]> | null = null;

/**
 * Vorschaubild für Events ohne Flyer (WhatsApp, Instagram, Google): Titel, Datum und Ort im Glas-Look.
 * Immer auf Deutsch, weil Vorschaubilder für alle zwischengespeichert werden.
 */
export async function GET(_req: Request, ctx: RouteContext<"/events/[id]/bild">) {
  const { id } = await ctx.params;
  const e = await getEvent(id);
  if (!e) return new Response("Not found", { status: 404 });
  const [regular, bold, ext] = await (fonts ??= Promise.all(["latin-500", "latin-700", "latin-ext-700"].map(font)));
  const c = CAT_COLOR[e.category];
  const title = tl(e.title, "de");
  const size = title.length > 60 ? 56 : title.length > 32 ? 70 : 88;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "56px 64px", color: "#fff", fontFamily: "Grotesk", fontWeight: 500, backgroundColor: "#0d0b1e", backgroundImage: `radial-gradient(circle at 100% 0%, ${c}99, transparent 55%), radial-gradient(circle at 0% 100%, #a66bff66, transparent 50%)` }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 700 }}>
          <div style={{ display: "flex", width: 60, height: 60, borderRadius: 20, background: "#d4ff3a", alignItems: "center", justifyContent: "center" }}>
            <svg width="32" height="32" viewBox="0 0 24 24"><path d="M3 21 21 3v18z" fill="#000" /></svg>
          </div>
          Place to be
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 700, color: c }}>
            <div style={{ width: 20, height: 20, borderRadius: 20, background: c }} />
            {dict("de").cat[e.category]}
          </div>
          <div style={{ display: "block", fontSize: size, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-0.02em", lineClamp: 3 }}>{title}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 36 }}>
          <div style={{ display: "flex", fontWeight: 700, color: e.cancelled ? "#ff4d2e" : "#d4ff3a" }}>
            {e.cancelled ? "Abgesagt" : `${dateNoToday(e.startsAt)}, ${timeOf(e.startsAt)} Uhr`}
          </div>
          <div style={{ display: "block", color: "#c3c4dc", lineClamp: 1 }}>{e.venue.name}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "Grotesk", data: regular as unknown as ArrayBuffer, weight: 500 },
        { name: "Grotesk", data: bold as unknown as ArrayBuffer, weight: 700 },
        { name: "GroteskExt", data: ext as unknown as ArrayBuffer, weight: 700 },
      ],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    },
  );
}
