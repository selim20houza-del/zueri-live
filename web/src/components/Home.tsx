"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { hotScore, isLegend } from "@/lib/hot";
import { isLive, useNow } from "@/lib/live";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { dayOffset, dayShort, timeOf, weekday } from "@/lib/time";
import { CATEGORIES, type Category, type EventItem } from "@/lib/types";
import Header from "./Header";
import { Heart, MapI, Search, Star } from "./Icons";
import LegalLinks from "./LegalLinks";
import Onboarding from "./Onboarding";
import { useApp } from "./Providers";

const EMOJI: Record<Category, string> = { party: "🪩", run: "🤝", shop: "🛍️", popup: "🍜", concert: "🎤" };

/**
 * Startseite: grosse Kacheln (Widgets) statt sofort Liste und Karte.
 * Jede Kachel öffnet /entdecken mit dem passenden Filter.
 */
export default function Home({ events, demo }: { events: EventItem[]; demo: boolean }) {
  const app = useApp();
  const router = useRouter();
  const { t, lang, prefs, favs, going } = app;
  const [q, setQ] = useState("");
  const [onb, setOnb] = useState(false);
  const showOnb = onb || (app.ready && (!prefs || prefs.age === undefined));
  const de = lang === "de";
  const now = useNow();

  const live = useMemo(() => events.filter((e) => !e.cancelled), [events]);
  const tonight = useMemo(() => live.filter((e) => dayOffset(e.startsAt) === 0 && timeOf(e.startsAt) >= "18:00"), [live]);
  const weekend = useMemo(() => live.filter((e) => dayOffset(e.startsAt) < 7 && [5, 6, 0].includes(weekday(e.startsAt))), [live]);
  // Grosse Kachel oben: heute Nacht, sonst das Wochenende, sonst die nächsten Events
  const hero = tonight.length
    ? { title: t.night, list: tonight, href: "/entdecken?tag=night" }
    : weekend.length
      ? { title: t.we, list: weekend, href: "/entdecken?tag=we" }
      : { title: de ? "Als Nächstes" : "Coming up", list: live, href: "/entdecken?tag=all" };
  const heroTop = [...hero.list]
    .sort((a, b) => hotScore(b, going.has(b.id) ? 1 : 0) + (isLegend(b) ? 10 : 0) - (hotScore(a, going.has(a.id) ? 1 : 0) + (isLegend(a) ? 10 : 0)))
    .slice(0, 6);

  const liveNow = events.filter((e) => isLive(e, now));

  const perCat = (c: Category) => {
    const list = live.filter((e) => e.category === c && dayOffset(e.startsAt) < 7);
    return { count: list.length };
  };
  const saved = events.filter((e) => favs.has(e.id) || going.has(e.id)).length;
  const hotCount = live.filter((e) => dayOffset(e.startsAt) < 7).length;
  const free = live.filter((e) => e.isFree).length;
  const today = new Intl.DateTimeFormat(de ? "de-CH" : "en-GB", { timeZone: "Europe/Zurich", weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/entdecken${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <div className="start">
      <Header />
      <div className="homeIn">
        <p className="hDate">{today}</p>
        <h2 className="hHi">{de ? "Was geht in Zürich?" : "What’s on in Zürich?"}</h2>

        <form className="search hSearch" onSubmit={search} role="search">
          <Search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} enterKeyHint="search" />
        </form>

        {liveNow.length > 0 && (
          <Link href="/entdecken?tag=live" className="liveBar">
            <span className="liveDot" aria-hidden="true" />
            <span>
              <b>{t.live}</b>
              <small>{liveNow.slice(0, 2).map((e) => tl(e.title, lang)).join(" · ")}{liveNow.length > 2 ? ` +${liveNow.length - 2}` : ""}</small>
            </span>
            <span className="wMore">{liveNow.length} →</span>
          </Link>
        )}

        {heroTop.length > 0 && (
          <section className="w wHero" aria-label={hero.title}>
            <Link href={hero.href} className="wHead">
              <span>
                <b>{hero.title}</b>
                <small>{hero.list.length} {hero.list.length === 1 ? "Event" : "Events"}</small>
              </span>
              <span className="wMore">{de ? "Alle" : "All"} →</span>
            </Link>
            <div className="wScroll">
              {heroTop.map((e) => (
                <Link key={e.id} href={`/events/${e.id}`} className="hmini" style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}>
                  <span className="miniTime">{dayShort(e.startsAt, lang)} · {timeOf(e.startsAt)}</span>
                  <b>{tl(e.title, lang)}</b>
                  <span className="meta">{e.venue.name}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <h3 className="hSec">{de ? "Worauf hast du Lust?" : "What are you into?"}</h3>
        <div className="tiles">
          <Link href="/entdecken?hot=1" className="tile tTop" style={{ "--c": "#ff4d2e" } as React.CSSProperties}>
            <span className="tileEmoji" aria-hidden>🔥</span>
            <b className="tileName">Hot</b>
            <span className="tileCount">{hotCount} {de ? "diese Woche" : "this week"}</span>
          </Link>
          {CATEGORIES.map((c) => {
            const { count } = perCat(c);
            return (
              <Link key={c} href={`/entdecken?kat=${c}`} className={`tile${c === "party" ? " tTop" : ""}`} style={{ "--c": CAT_COLOR[c] } as React.CSSProperties}>
                <span className="tileEmoji" aria-hidden>{EMOJI[c]}</span>
                <b className="tileName">{t.cat[c]}</b>
                <span className="tileCount">
                  {count ? `${count} ${de ? "diese Woche" : "this week"}` : de ? "Diese Woche nichts" : "Nothing this week"}
                </span>
              </Link>
            );
          })}
        </div>

        <div className="quick">
          <Link href="/entdecken?tag=fy" className="q"><Star /><b>{t.fy}</b><small>{de ? "nach Geschmack" : "your taste"}</small></Link>
          <Link href="/entdecken?ansicht=karte" className="q"><MapI /><b>{t.map}</b><small>{de ? "alles in der Nähe" : "what’s near"}</small></Link>
          <Link href="/entdecken?tag=fav" className="q"><Heart /><b>{t.fav}</b><small>{saved}</small></Link>
          <Link href="/kalender" className="q"><span className="qEmoji" aria-hidden>📅</span><b>{de ? "Kalender" : "Calendar"}</b><small>{de ? "Wochen voraus" : "plan ahead"}</small></Link>
          {free > 0 && <Link href="/entdecken?gratis=1" className="q"><span className="qEmoji" aria-hidden>🆓</span><b>{t.free}</b><small>{free}</small></Link>}
        </div>

        <Link href="/entdecken" className="act pri hAll">{de ? `Alle ${live.length} Events ansehen` : `See all ${live.length} events`}</Link>
        {demo && <p className="sample">{t.sample}</p>}
        <LegalLinks />
        <footer className="foot">
          {app.isAdmin ? <Link href="/admin">Admin-Bereich</Link> : <Link href="/admin/login">Admin-Anmeldung</Link>}
        </footer>
      </div>
      {showOnb && <Onboarding onDone={() => setOnb(false)} />}
    </div>
  );
}
