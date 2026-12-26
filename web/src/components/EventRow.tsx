"use client";
import Link from "next/link";
import { friendLine } from "@/lib/friends";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { isLive } from "@/lib/live";
import { dateShort, dayShort, timeOf } from "@/lib/time";
import type { EventCard } from "@/lib/types";
import { Poster } from "./Flyer";
import { HotBadge } from "./Hot";
import { Heart } from "./Icons";
import { useApp } from "./Providers";

type Props = {
  event: EventCard;
  now: number | null;
  /** Platz im Hot-Ranking */
  rank?: number;
  /** Tag vor der Uhrzeit zeigen (wenn die Liste nicht nach Tagen gruppiert ist) */
  showDay?: boolean;
  /** Wie showDay, aber mit Datum (für Events, die weiter weg sind) */
  showDate?: boolean;
  selected?: boolean;
  onHover?: () => void;
  /** Namen von DJs oder Veranstaltern, denen man folgt */
  followed?: string[];
};

/** Eine Event-Karte in der Liste: Flyer, Zeit, Titel, Ort, Line-up und höchstens eine Zeile Einschätzung */
export default function EventRow({ event: e, now, rank, showDay, showDate, selected, onHover, followed = [] }: Props) {
  const { t, lang, favs, going, friends, toggleFav } = useApp();
  const who = e.category === "party" || e.category === "concert"
    ? e.lineup.map((l) => l.artist.name).join(", ")
    : e.details.map((d) => tl(d.value, lang)).join(" · ");
  const mine = going.has(e.id);
  const social = [mine && t.youGo, friends[e.id]?.length > 0 && friendLine(friends[e.id], lang), followed.length > 0 && `${t.youFollow} ${followed.join(", ")}`].filter(Boolean);
  return (
    <article className={"ev" + (selected ? " on" : "") + (e.cancelled ? " off" : "")} style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties} onMouseEnter={onHover}>
      <Link href={`/events/${e.id}`} className="evLink">
        <span className="evPic">
          <Poster src={e.flyerUrl} cat={e.category} />
          {rank && <b className="rank">{rank}</b>}
        </span>
        <span className="evBody">
          <span className="evTop">
            <b className="time">{showDate ? dateShort(e.startsAt, lang) + " " : showDay && dayShort(e.startsAt, lang) + " "}{timeOf(e.startsAt)}</b>
            <span className="tag"><i />{t.catS[e.category]}</span>
          </span>
          {isLive(e, now) && <b className="liveTag"><span className="liveDot" aria-hidden="true" />{t.liveNow}</b>}
          {e.cancelled && <b className="flag off">{t.cancelled}</b>}
          {!e.cancelled && e.changeNote && <b className="flag chg">{t.changed}: {e.changeNote}</b>}
          <b className="t">{tl(e.title, lang)}</b>
          <span className="meta">{e.venue.name} · {e.venue.district}</span>
          {who && <span className="who">{who}</span>}
          {!e.cancelled && <HotBadge event={e} />}
          {social.length > 0 && <b className="soc">{social.join(" · ")}</b>}
        </span>
      </Link>
      <button className="heart" aria-pressed={favs.has(e.id)} aria-label={`${t.save}: ${tl(e.title, lang)}`} onClick={() => toggleFav(e.id)}>
        <Heart />
      </button>
    </article>
  );
}
