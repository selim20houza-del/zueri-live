"use client";
import Link from "next/link";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { dayShort, timeOf } from "@/lib/time";
import type { EventItem } from "@/lib/types";
import { HotLine } from "./Hot";
import { useApp } from "./Providers";

/** Rangliste für den Wochen-Tipp: Platz, Tag, Titel, Ort, Flammen */
export default function TippList({ events }: { events: EventItem[] }) {
  const { lang, t } = useApp();
  return (
    <ol className="tipp">
      {events.map((e, i) => (
        <li key={e.id} style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}>
          <Link href={`/events/${e.id}`}>
            <span className="tippN">{i + 1}</span>
            <span className="tippB">
              <span className="tag"><i />{dayShort(e.startsAt, lang)} · {timeOf(e.startsAt)}{t.uhr}{e.genres.length ? " · " + e.genres.slice(0, 2).join(", ") : ""}</span>
              <b>{tl(e.title, lang)}</b>
              <span className="meta">{e.venue.name}{e.lineup.length ? ` · ${e.lineup.slice(0, 3).map((l) => l.artist.name).join(", ")}` : ""}</span>
              <HotLine event={e} />
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}
