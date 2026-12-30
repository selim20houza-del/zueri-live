"use client";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ageFit, hotScore, isLegend, matchScore } from "@/lib/hot";
import { isLive, useNow } from "@/lib/live";
import { saveList, savedList } from "@/lib/in-app";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { fold, matches, wordsOf } from "@/lib/search";
import { dateShort, dayLabel, dayOffset, timeOf, weekday } from "@/lib/time";
import { CATEGORIES, type Category, type EventCard } from "@/lib/types";
import Header from "./Header";
import EventRow from "./EventRow";
import FilterSheet from "./FilterSheet";
import { NAV_EVENT, type NavWish } from "./BottomNav";
import { Search, Sliders, X } from "./Icons";
import Onboarding from "./Onboarding";
import { useApp } from "./Providers";

const EventMap = dynamic(() => import("./EventMap"), { ssr: false });

export type Day = "live" | "fy" | "all" | "night" | "0" | "1" | "we" | "fav";
/** Start-Filter aus dem Link der Startseite (z. B. /entdecken?kat=party) */
export type Initial = { day?: Day; cats?: Category[]; genres?: string[]; hot?: boolean; free?: boolean; q?: string; view?: "list" | "map" };

export default function Explorer({ events, demo, initial: fromUrl = {} }: { events: EventCard[]; demo: boolean; initial?: Initial }) {
  const app = useApp();
  const router = useRouter();
  const { t, lang, prefs, favs, going, follows, friends } = app;
  // Nach «Zurück» von einem Event: gleiche Filter und gleiche Stelle wie vorher
  const [back] = useState(() => savedList<Initial & { top: number }>());
  const initial = back ?? fromUrl;
  // Mit Kategorie oder Suche von der Startseite: alle Tage zeigen, nicht nur «Für dich»
  const [day, setDay] = useState<Day | null>(initial.day ?? (initial.cats?.length || initial.q || initial.free || initial.hot ? "all" : null));
  const [cats, setCats] = useState<Set<Category>>(new Set(initial.cats));
  const [genres, setGenres] = useState<Set<string>>(new Set(initial.genres));
  const [free, setFree] = useState(Boolean(initial.free));
  const [hot, setHot] = useState(Boolean(initial.hot));
  const [q, setQ] = useState(initial.q ?? "");
  const [view, setView] = useState<"list" | "map">(initial.view ?? "list");
  const [sel, setSel] = useState<string | null>(null);
  const [onb, setOnb] = useState(false);
  const [sheet, setSheet] = useState(false);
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
  // Ansicht und Filter in der Adresse festhalten (für die Leiste unten und den Zurück-Knopf)
  useEffect(() => {
    const u = new URL(window.location.href);
    const put = (k: string, v: string | null | false) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
    put("ansicht", view === "map" && "karte");
    put("tag", day);
    put("kat", [...cats].join(","));
    put("musik", [...genres].join(","));
    put("hot", hot && "1");
    put("gratis", free && "1");
    put("q", q.trim());
    if (u.href !== window.location.href) window.history.replaceState(null, "", u.href);
  }, [view, day, cats, genres, hot, free, q]);

  const listRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (back && listRef.current) listRef.current.scrollTop = back.top;
  }, [back]);
  const remember = () =>
    saveList({ day: day ?? undefined, cats: [...cats], genres: [...genres], hot, free, q, view, top: listRef.current?.scrollTop ?? 0 });

  // "Für dich" ist der Start, sobald Interessen gespeichert sind
  const curDay: Day = day ?? (prefs ? "fy" : "all");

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

  // Durchsuchbarer Text pro Event, einmal vorbereitet
  const hay = useMemo(() => new Map(events.map((e) => [e.id, fold([tl(e.title, lang), e.venue.name, e.venue.address, e.venue.district, e.organizer.name, t.cat[e.category], ...e.genres, ...e.lineup.map((l) => l.artist.name)].join(" "))])), [events, lang, t]);

  const list = useMemo(() => {
    const words = wordsOf(q);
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
      // Gemerkt zeigt immer alles, auch wenn vorher Filter gesetzt waren
      if (curDay === "fav") return true;
      // Abgesagte Events nur dort zeigen, wo man sie gemerkt hat oder hingehen wollte
      if (e.cancelled && !favs.has(e.id) && !going.has(e.id)) return false;
      if (free && !e.isFree) return false;
      if (cats.size && !cats.has(e.category)) return false;
      if (genres.size && e.category === "party" && !e.genres.some((g) => genres.has(g))) return false;
      return matches(hay.get(e.id)!, words);
    });
    if (hot && curDay !== "fav") {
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
  }, [events, hay, curDay, free, hot, cats, genres, q, favs, going, follows, friends, prefs, now]);
  const mapEvents = useMemo(() => list.filter((e) => !e.cancelled), [list]);
  const liveCount = useMemo(() => events.filter((e) => isLive(e, now)).length, [events, now]);

  const active = free || hot || (curDay !== "all" && curDay !== "fy") || cats.size > 0 || genres.size > 0 || q.trim() !== "";
  // Gesucht und nichts gefunden: Gibt es Treffer an anderen Tagen oder in anderen Kategorien?
  const words = wordsOf(q);
  const elsewhere = list.length === 0 && curDay !== "fav" && words.length ? events.filter((e) => !e.cancelled && matches(hay.get(e.id)!, words)).length : 0;
  const searchAll = () => {
    setDay("all"); setFree(false); setHot(false); setCats(new Set()); setGenres(new Set());
  };
  const reset = () => {
    setDay(null); setFree(false); setHot(false); setCats(new Set()); setGenres(new Set()); setQ("");
  };
  const toggle = <T,>(s: Set<T>, v: T) => {
    const n = new Set(s);
    if (n.has(v)) n.delete(v);
    else n.add(v);
    return n;
  };

  const DAYS: [Day, string][] = [["fy", t.fy], ["0", t.today], ["1", t.tom], ["we", t.we], ["all", t.all]];
  // «Heute Nacht» gibt es nur noch über alte Links
  if (curDay === "night") DAYS.splice(1, 0, ["night", t.night]);
  const inSheet = Number(hot) + Number(free) + genres.size;
  const fav = curDay === "fav";
  const ranked = hot && !fav;
  const selEvent = events.find((e) => e.id === sel);

  return (
    <div className="app" data-view={view} onClickCapture={remember}>
      <div className="side">
        <Header />
        {/* Auf dem Handy ist der Seitenkopf hier ausgeblendet: Überschrift für Vorlese-Programme */}
        <h1 className="vh">{t.discover}</h1>
        {fav ? (
          <div className="favHead">
            <h2>{t.fav}</h2>
            <button className="linkbtn wideOnly" onClick={reset}>{t.all} {t.events}</button>
          </div>
        ) : (
          <>
            <div className="searchRow">
              <label className="search">
                <Search />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} />
              </label>
              <button className="iconbtn filterBtn" aria-label={inSheet ? `${t.filter} (${inSheet})` : t.filter} aria-haspopup="dialog" onClick={() => setSheet(true)}>
                <Sliders />{inSheet > 0 && <b>{inSheet}</b>}
              </button>
            </div>
            <div className="filters">
              <div className="row days" role="group" aria-label={lang === "de" ? "Tag" : "Day"}>
                {DAYS.map(([k, n]) => (
                  <button key={k} aria-pressed={curDay === k} onClick={() => (k === "fy" && app.ready && !prefs ? setOnb(true) : setDay(k))}>{n}</button>
                ))}
                {(liveCount > 0 || curDay === "live") && (
                  <button aria-pressed={curDay === "live"} onClick={() => setDay(curDay === "live" ? null : "live")}>
                    <span className="liveDot" aria-hidden="true" />Live
                  </button>
                )}
              </div>
              <div className="row" role="group" aria-label={lang === "de" ? "Kategorie" : "Category"}>
                {CATEGORIES.map((c) => (
                  <Fragment key={c}>
                    <button className="chip" style={{ "--c": CAT_COLOR[c] } as React.CSSProperties} aria-pressed={cats.has(c)}
                      onClick={() => {
                        const n = toggle(cats, c);
                        setCats(n);
                        if (c === "party" && !n.has("party")) setGenres(new Set());
                      }}>
                      <i />{t.catS[c]}
                    </button>
                    {c === "party" && cats.has("party") && (
                      <button className="chip g" aria-haspopup="dialog" onClick={() => setSheet(true)}>{genres.size ? [...genres].join(", ") : t.music} ▾</button>
                    )}
                  </Fragment>
                ))}
              </div>
              <div className="count">
                <span>{list.length === 1 ? t.event1 : `${list.length} ${t.events}`}{ranked && <> · {t.rankBy}</>}</span>
                {active && <button className="linkbtn" onClick={reset}>{t.reset}</button>}
              </div>
            </div>
          </>
        )}

        <main className="list" ref={listRef}>
          {list.length === 0 && (
            <div className="empty">
              <b>{fav ? t.favEmptyT : t.emptyT}</b>
              {elsewhere > 0 ? (
                <>
                  {elsewhere === 1 ? t.elsewhere1 : `${elsewhere} ${t.elsewhere}`}
                  <button className="act pri" onClick={searchAll}>{t.showAll}</button>
                </>
              ) : fav ? t.favEmpty : t.empty}
            </div>
          )}
          {list.map((e, i) => {
            const dl = dayLabel(e.startsAt, lang);
            const head = !ranked && (i === 0 || dayOffset(list[i - 1].startsAt) !== dayOffset(e.startsAt));
            return (
              <Fragment key={e.id}>
                {head && <h2 className="day">{dl}<small>{dateShort(e.startsAt, lang)}</small></h2>}
                <EventRow event={e} now={now} rank={ranked ? i + 1 : undefined} showDay={ranked} selected={sel === e.id}
                  followed={followedIn(e)} onHover={wide ? () => setSel(e.id) : undefined} />
              </Fragment>
            );
          })}
          {demo && <div className="sample">{t.sample}</div>}
        </main>
      </div>

      <section className="mapPane" aria-label={t.map}>
        {mapUsed && <EventMap
          events={mapEvents}
          selectedId={sel}
          onSelect={(id) => {
            if (window.innerWidth >= 900) router.push(`/events/${id}`);
            else setSel(id);
          }}
        />}
        {selEvent && view === "map" && (
          <div className="peek">
            <EventRow event={selEvent} now={now} showDay />
            <button className="iconbtn peekX" aria-label={t.close} onClick={() => setSel(null)}><X /></button>
          </div>
        )}
      </section>

      {sheet && (
        <FilterSheet count={list.length} hot={hot} setHot={setHot} free={free} setFree={setFree} genres={genres}
          toggleGenre={(g) => {
            // Musikrichtungen gibt es nur bei Partys, deshalb Party gleich mit auswählen
            setGenres(toggle(genres, g));
            if (!cats.has("party")) setCats(new Set([...cats, "party"]));
          }}
          onPrefs={() => setOnb(true)} onReset={reset} onClose={() => setSheet(false)} />
      )}
      {onb && <Onboarding onDone={() => { setOnb(false); setDay(null); }} />}
    </div>
  );
}
