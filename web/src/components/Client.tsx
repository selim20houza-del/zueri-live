"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tl } from "@/lib/i18n";
import { dateLong, timeOf } from "@/lib/time";
import type { EventItem } from "@/lib/types";
import { Heart, People, Share } from "./Icons";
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

/** Wie viele hingehen, mit der eigenen Zusage mitgezählt */
export function GoingCount({ event }: { event: EventItem }) {
  const { t, going } = useApp();
  const on = going.has(event.id);
  const n = event.going + (on ? 1 : 0);
  return <div className="fact"><People /><div><b>{n ? `${n} ${t.going}` : t.goAsk}</b>{on ? t.youGo : t.beOne}</div></div>;
}

/** Leiste unten auf der Event-Seite: das Wichtigste ist immer mit dem Daumen erreichbar */
export function EventBar({ event, over }: { event: EventItem; over: boolean }) {
  const { t, favs, toggleFav, going, toggleGoing } = useApp();
  const on = going.has(event.id);
  const tickets = !event.cancelled && !over && event.ticketUrl;
  return (
    <div className="evBar">
      <button className="heart" aria-pressed={favs.has(event.id)} aria-label={favs.has(event.id) ? t.saved : t.save} onClick={() => toggleFav(event.id)}><Heart size={24} /></button>
      {event.cancelled
        ? <b className="evOff">{t.cancelled}</b>
        : over
        ? <Link href="/entdecken" className="act pri">{t.whatsOn}</Link>
        : <button className={"act" + (tickets ? "" : " pri")} aria-pressed={on} onClick={() => toggleGoing(event.id)}>{on ? "✓ " + t.imGoing : t.goQ}</button>}
      {tickets && <a className="act pri" href={event.ticketUrl!} target="_blank" rel="noopener">{event.isFree ? t.info : t.buy} ↗</a>}
    </div>
  );
}

/** Teilen: auf dem Handy das Teilen-Menü (mit WhatsApp, Instagram usw.), sonst direkt WhatsApp */
export function ShareButton({ event }: { event: EventItem }) {
  const { t, lang } = useApp();
  const share = () => {
    const text = `${tl(event.title, lang)} – ${dateLong(event.startsAt, lang)}, ${timeOf(event.startsAt)}${t.uhr}, ${event.venue.name}. ${t.waTxt}`;
    const url = window.location.href;
    if (navigator.share) navigator.share({ text, url }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`, "_blank", "noopener");
  };
  return <button className="backbtn shareBtn" aria-label={lang === "de" ? "Teilen" : "Share"} onClick={share}><Share /></button>;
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
