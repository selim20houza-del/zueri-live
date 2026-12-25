"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ageFit, hotScore, isLegend, matchScore } from "@/lib/hot";
import { isLive, useNow } from "@/lib/live";
import { friendLine } from "@/lib/friends";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { dateShort, dayLabel, dayShort, dayOffset, timeOf, untilOf, weekday } from "@/lib/time";
import { CATEGORIES, GENRES, type Category, type EventCard } from "@/lib/types";
import Header from "./Header";
import { FlyerThumb } from "./Flyer";
import { HotLine } from "./Hot";
import { NAV_EVENT, type NavWish } from "./BottomNav";
import { Flame, Heart, Search, Star, X } from "./Icons";
import Onboarding from "./Onboarding";
import { useApp } from "./Providers";

const EventMap = dynamic(() => import("./EventMap"), { ssr: false });

export type Day = "live" | "fy" | "all" | "night" | "0" | "1" | "we" | "fav";
/** Start-Filter aus dem Link der Startseite (z. B. /entdecken?kat=party) */
export type Initial = { day?: Day; cat?: Category; hot?: boolean; free?: boolean; q?: string; view?: "list" | "map" };

export default function Explorer({ events, demo, initial = {} }: { events: EventCard[]; demo: boolean; initial?: Initial }) {
  const app = useApp();
  const router = useRouter();
  const { t, lang, prefs, favs, going, follows, friends } = app;
  // Mit Kategorie oder Suche von der Startseite: alle Tage zeigen, nicht nur «Für dich»
  const [day, setDay] = useState<Day | null>(initial.day ?? (initial.cat || initial.q || initial.free ? "all" : null));
  const [cats, setCats] = useState<Set<Category>>(new Set(initial.cat ? [initial.cat] : []));
  const [genres, setGenres] = useState<Set<string>>(new Set());
  const [free, setFree] = useState(Boolean(initial.free));
  const [hot, setHot] = useState(Boolean(initial.hot));
  const [q, setQ] = useState(initial.q ?? "");
  const [view, setView] = useState<"list" | "map">(initial.view ?? "list");
  const [sel, setSel] = useState<string | null>(null);
  const [onb, setOnb] = useState(false);
  const now = useNow();
  // Die Karte braucht viel Rechenleistung und Daten: erst starten, wenn man sie wirklich sieht
  // (Handy: Ansicht «Karte», breiter Bildschirm: immer neben der Liste). Danach bleibt sie bestehen.
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const [mapUsed, setMapUsed] = useState(view === "map");
  if (!mapUsed && (wide || view === "map")) setMapUsed(true);
  // Nur den Programm-Code der Karte in Ruhe vorladen, damit sie beim Antippen schnell da ist
  useEffect(() => {
    const id = setTimeout(() => {
      import("./EventMap");
      import("maplibre-gl");
    }, 3000);
    return () => clearTimeout(id);
  }, []);

  // Leiste unten: Liste, Karte oder Gemerkt umschalten, ohne die Seite neu zu laden
  useEffect(() => {
    const on = (ev: Event) => {
      const w = (ev as CustomEvent<NavWish>).detail;
      if (w.view === "map") setSel(null);
      setView(w.view);
      if (w.day !== undefined) setDay(w.day);
    };
    window.addEventListener(NAV_EVENT, on);
    return () => window.removeEventListener(NAV_EVENT, on);
  }, []);
  // Ansicht und Tag in der Adresse festhalten (für die Leiste unten und den Zurück-Knopf)
  useEffect(() => {
    const u = new URL(window.location.href);
    if (view === "map") u.searchParams.set("ansicht", "karte");
    else u.searchParams.delete("ansicht");
    if (day) u.searchParams.set("tag", day);
    else u.searchParams.delete("tag");
    if (u.href !== window.location.href) window.history.replaceState(null, "", u.href);
  }, [view, day]);

  // "Für dich" ist der Start, sobald Interessen gespeichert sind
  const curDay: Day = day ?? (prefs ? "fy" : "all");
  // Wer schon Interessen gespeichert hat, aber noch kein Alter, wird einmal nach dem Alter gefragt
  const showOnb = onb || (app.ready && (!prefs || prefs.age === undefined));

  const followedIn = (e: EventCard) => {
    const n: string[] = [];
    if (follows.has("org:" + e.organizer.slug)) n.push(e.organizer.name);
    for (const l of e.lineup) if (follows.has("dj:" + l.artist.slug)) n.push(l.artist.name);
    return n;
  };
  const forYou = (e: EventCard) => {
    if (going.has(e.id) || followedIn(e).length || friends[e.id]) return true;
    if (!prefs) return true;
    if (ageFit(e, prefs.age) === "no") return false;
    if (prefs.cats.length && !prefs.cats.includes(e.category)) return false;
    return e.category !== "party" || !prefs.genres.length || e.genres.some((g) => prefs.genres.includes(g));
  };

  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    const out = events.filter((e) => {
      const o = dayOffset(e.startsAt);
      const wd = weekday(e.startsAt);
      const dayOk =
        curDay === "all" ||
        (curDay === "live" && isLive(e, now)) ||
        (curDay === "fy" && forYou(e)) ||
        (curDay === "night" && o === 0 && timeOf(e.startsAt) >= "18:00") ||
        (curDay === "0" && o === 0) ||
        (curDay === "1" && o === 1) ||
        (curDay === "we" && o < 7 && [5, 6, 0].includes(wd)) ||
        (curDay === "fav" && (favs.has(e.id) || going.has(e.id)));
      if (!dayOk) return false;
      // Abgesagte Events nur dort zeigen, wo man sie gemerkt hat oder hingehen wollte
      if (e.cancelled && !favs.has(e.id) && !going.has(e.id)) return false;
      if (free && !e.isFree) return false;
      if (cats.size && !cats.has(e.category)) return false;
      if (genres.size && e.category === "party" && !e.genres.some((g) => genres.has(g))) return false;
      if (!qq) return true;
      const hay = [tl(e.title, lang), e.venue.name, e.venue.address, e.venue.district, e.organizer.name, t.cat[e.category], ...e.genres, ...e.lineup.map((l) => l.artist.name)]
        .join(" ")
        .toLowerCase();
      return hay.includes(qq);
    });
    if (hot) {
      // Hot-Ranking: heissestes Event zuerst, abgesagte gehören nicht ins Ranking
      out.splice(0, out.length, ...out.filter((e) => !e.cancelled));
      const sc = new Map(out.map((e) => [e.id, hotScore(e, going.has(e.id) ? 1 : 0) + (isLegend(e) ? 10 : 0)]));
      return out.sort((a, b) => sc.get(b.id)! - sc.get(a.id)! || a.startsAt.localeCompare(b.startsAt));
    }
    if (curDay === "fy" && prefs) {
      // Für dich: pro Tag zuerst, was am besten zu Alter und Geschmack passt
      const sc = new Map(out.map((e) => [e.id, matchScore(e, prefs.age, prefs.genres) + (going.has(e.id) || followedIn(e).length ? 50 : 0)]));
      return out.sort((a, b) => dayOffset(a.startsAt) - dayOffset(b.startsAt) || sc.get(b.id)! - sc.get(a.id)! || a.startsAt.localeCompare(b.startsAt));
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, curDay, free, hot, cats, genres, q, lang, favs, going, follows, friends, prefs, now]);
  const mapEvents = useMemo(() => list.filter((e) => !e.cancelled), [list]);
  const liveCount = useMemo(() => events.filter((e) => isLive(e, now)).length, [events, now]);

  const active = free || hot || (curDay !== "all" && curDay !== "fy") || cats.size > 0 || genres.size > 0 || q.trim() !== "";
  const reset = () => {
    setDay(null); setFree(false); setHot(false); setCats(new Set()); setGenres(new Set()); setQ("");
  };
  const toggle = <T,>(s: Set<T>, v: T) => {
    const n = new Set(s);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  };

  const DAYS: [Day, string][] = [["fy", t.fy], ["all", t.all], ["night", t.night], ["0", t.today], ["1", t.tom], ["we", t.we], ["fav", t.fav]];
  const selEvent = events.find((e) => e.id === sel);

  return (
    <div className="app" data-view={view}>
      <aside className="side">
        <Header />
        <label className="search">
          <Search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} />
        </label>
        <div className="filters">
          <div className="row" role="group">
            <button className="chip hotc" aria-pressed={hot} onClick={() => setHot(!hot)}><Flame size={16} />{t.hotRank}</button>
            {(liveCount > 0 || curDay === "live") && (
              <button className="chip livec" aria-pressed={curDay === "live"} onClick={() => setDay(curDay === "live" ? null : "live")}>
                <span className="liveDot" aria-hidden="true" />{t.live}{liveCount > 0 && <small>{liveCount}</small>}
              </button>
            )}
            {DAYS.map(([k, n]) => (
              <button key={k} className="chip" aria-pressed={curDay === k} onClick={() => setDay(k)}>
                {k === "fy" && <Star />}
                {k === "fav" && <Heart size={16} />}
                {n}
              </button>
            ))}
            <button className="chip" aria-pressed={free} onClick={() => setFree(!free)}>{t.free}</button>
          </div>
          <div className="row" role="group">
            {CATEGORIES.map((c) => (
              <button key={c} className="chip" style={{ "--c": CAT_COLOR[c] } as React.CSSProperties} aria-pressed={cats.has(c)}
                onClick={() => {
                  const n = toggle(cats, c);
                  setCats(n);
                  if (!n.has("party")) setGenres(new Set());
                }}>
                <i />{t.cat[c]}
              </button>
            ))}
          </div>
          {cats.has("party") && (
            <div className="row" role="group" aria-label={t.genre}>
              <span className="glab">{t.genre}</span>
              {GENRES.map((g) => (
                <button key={g} className="chip g" aria-pressed={genres.has(g)} onClick={() => setGenres(toggle(genres, g))}>{g}</button>
              ))}
            </div>
          )}
          <div className="count">
            <span>
              {list.length === 1 ? t.event1 : `${list.length} ${t.events}`}
              {hot && <> · {t.rankBy}</>}
              {curDay === "fy" && (<> · <button className="linkbtn" onClick={() => setOnb(true)}>{t.editPrefs}</button></>)}
            </span>
            {active && <button className="linkbtn" onClick={reset}>{t.reset}</button>}
          </div>
        </div>

        <main className="list">
          {list.length === 0 && (
            <div className="empty">
              <b>{curDay === "fav" ? t.favEmptyT : t.emptyT}</b>
              {curDay === "fav" ? t.favEmpty : t.empty}
            </div>
          )}
          {list.map((e, i) => {
            const dl = dayLabel(e.startsAt, lang);
            const head = hot ? null : i === 0 || dayLabel(list[i - 1].startsAt, lang) !== dl ? (
              <div className="day">{dl}<small>{dateShort(e.startsAt, lang)}</small></div>
            ) : null;
            const fol = followedIn(e);
            const who = e.category === "party"
              ? t.djs + e.lineup.map((l) => l.artist.name).join(", ")
              : e.category === "concert"
                ? e.lineup.map((l) => l.artist.name).join(" · ")
                : e.details.slice(0, 2).map((d) => tl(d.value, lang)).join(" · ");
            return (
              <div key={e.id}>
                {head}
                <div className={"ev" + (sel === e.id ? " on" : "") + (e.cancelled ? " off" : "")} style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}
                  onMouseEnter={wide ? () => setSel(e.id) : undefined}>
                  <Link href={`/events/${e.id}`} className="time" style={{ textDecoration: "none" }}>
                    {hot ? (
                      <><span className="rank">#{i + 1}</span><small>{dayShort(e.startsAt, lang)}<br />{timeOf(e.startsAt)}</small></>
                    ) : (
                      <>{timeOf(e.startsAt)}<small>{t.until} {untilOf(e.startsAt, e.endsAt, lang)}</small></>
                    )}
                  </Link>
                  <Link href={`/events/${e.id}`} className="evb">
                    <div>
                    <span className="tag"><i />{t.cat[e.category]}{e.genres.length ? " · " + e.genres.join(", ") : ""}</span>
                    {isLive(e, now) && <b className="liveTag"><span className="liveDot" aria-hidden="true" />{t.liveNow}</b>}
                    {e.cancelled && <b className="flag off">{t.cancelled}</b>}
                    {!e.cancelled && e.changeNote && <b className="flag chg">{t.changed}: {e.changeNote}</b>}
                    <div className="t">{tl(e.title, lang)}</div>
                    <div className="meta">{e.venue.name} · {e.venue.district}</div>
                    {who && <div className="who">{who}</div>}
                    {!e.cancelled && <HotLine event={e} />}
                    <div className="soc">
                      {e.going + (going.has(e.id) ? 1 : 0)} {t.going}
                      {fol.length > 0 && <> · <b>{t.youFollow} {fol.join(", ")}</b></>}
                      {going.has(e.id) && <> · <b>{t.youGo}</b></>}
                      {friends[e.id]?.length > 0 && <> · <b className="frGo">{friendLine(friends[e.id], lang)}</b></>}
                    </div>
                    </div>
                    <FlyerThumb src={e.flyerUrl} />
                  </Link>
                  <button className="heart" aria-pressed={favs.has(e.id)} aria-label={t.save} onClick={() => app.toggleFav(e.id)}>
                    <Heart />
                  </button>
                </div>
              </div>
            );
          })}
          {demo && <div className="sample">{t.sample}</div>}
        </main>
      </aside>

      <section className="mapPane" aria-label={t.map}>
        {mapUsed && <EventMap
          events={mapEvents}
          selectedId={sel}
          onSelect={(id) => {
            if (window.innerWidth >= 900) router.push(`/events/${id}`);
            else setSel(id);
          }}
        />}
        {selEvent && view === "map" ? (
          <div className="peek" style={{ "--c": CAT_COLOR[selEvent.category] } as React.CSSProperties}>
            <div>
              <span className="tag"><i />{t.cat[selEvent.category]}</span>
              <div className="t">{tl(selEvent.title, lang)}</div>
              <div className="meta">{dayLabel(selEvent.startsAt, lang)}, {timeOf(selEvent.startsAt)} · {selEvent.venue.name}</div>
            </div>
            <button className="iconbtn" aria-label={t.close} onClick={() => setSel(null)}><X /></button>
            <Link className="go" href={`/events/${selEvent.id}`}>{t.details}</Link>
          </div>
        ) : (
          <div className="legend">
            {CATEGORIES.map((c) => (
              <span key={c} style={{ "--c": CAT_COLOR[c] } as React.CSSProperties}><i />{t.cat[c]}</span>
            ))}
            <span>
              <svg width="18" height="10" aria-hidden="true"><path d="M0 5h18" stroke="#d4ff3a" strokeWidth="2.5" strokeDasharray="5 3" /></svg>
              {t.boundary}
            </span>
          </div>
        )}
      </section>


      {showOnb && <Onboarding onDone={() => { setOnb(false); setDay(null); }} />}
    </div>
  );
}
