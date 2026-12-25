"use client";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { dateLong, timeOf } from "@/lib/time";
import type { EventItem } from "@/lib/types";
import { Heart, People, Route, Share } from "./Icons";
import { useApp } from "./Providers";

const EventMap = dynamic(() => import("./EventMap"), { ssr: false });

/** Kleine Karte weiter unten auf der Event-Seite: lädt erst, wenn man in ihre Nähe scrollt */
export function MiniMap({ event }: { event: EventItem }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver((en) => en.some((x) => x.isIntersecting) && setNear(true), { rootMargin: "400px" });
    if (box.current) io.observe(box.current);
    return () => io.disconnect();
  }, []);
  return (
    <div className="mini" ref={box}>
      {near && <EventMap events={[event]} selectedId={event.id} mini />}
    </div>
  );
}

export function GoingBlock({ event }: { event: EventItem }) {
  const { t, going, toggleGoing } = useApp();
  const on = going.has(event.id);
  return (
    <>
      <div className="fact">
        <People />
        <div><b>{event.going + (on ? 1 : 0)} {t.going}</b>{on ? t.youGo : t.beOne}</div>
      </div>
      <button className="act goBtn" aria-pressed={on} onClick={() => toggleGoing(event.id)}
        style={{ "--c": CAT_COLOR[event.category] } as React.CSSProperties}>
        {on ? "✓ " + t.imGoing : t.goQ}
      </button>
    </>
  );
}

export function EventButtons({ event }: { event: EventItem }) {
  const { t, lang, favs, toggleFav } = useApp();
  const text = `${tl(event.title, lang)} – ${dateLong(event.startsAt, lang)}, ${timeOf(event.startsAt)}${t.uhr}, ${event.venue.name}. ${t.waTxt}`;
  const url = typeof window !== "undefined" ? window.location.href : "";
  return (
    <div className="acts">
      <button className="act" aria-pressed={favs.has(event.id)} onClick={() => toggleFav(event.id)}>
        <Heart size={18} />{favs.has(event.id) ? t.saved : t.save}
      </button>
      <a className="act" href={`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`} target="_blank" rel="noopener">
        <Share />WhatsApp
      </a>
      <a className="act pri" href={`https://www.google.com/maps/dir/?api=1&destination=${event.venue.lat},${event.venue.lng}`} target="_blank" rel="noopener">
        <Route />{t.route}
      </a>
    </div>
  );
}

export function FollowButton({ target, color }: { target: string; color: string }) {
  const { t, follows, toggleFollow, push, setPush } = useApp();
  const on = follows.has(target);
  return (
    <>
      <button className="act goBtn" aria-pressed={on} onClick={() => toggleFollow(target)} style={{ "--c": color, margin: "0 0 12px" } as React.CSSProperties}>
        {on ? "✓ " + t.following : t.follow}
      </button>
      {on && push === "off" && (
        <button className="pushAsk" onClick={() => setPush(true)}>{t.pushAsk}</button>
      )}
      {on && push === "ios" && <p className="meta pushHint">{t.pushIos}</p>}
    </>
  );
}
