"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { hotScore, isLegend } from "@/lib/hot";
import { isLive, useNow } from "@/lib/live";
import { CAT_COLOR, CAT_EMOJI, tl } from "@/lib/i18n";
import { dayOffset, dayShort, timeOf, weekday } from "@/lib/time";
import { CATEGORIES, type EventCard } from "@/lib/types";
import EventRow from "./EventRow";
import { Poster } from "./Flyer";
import Header from "./Header";
import { HotBadge } from "./Hot";
import { Search } from "./Icons";
import LegalLinks from "./LegalLinks";
import Onboarding from "./Onboarding";
import { useApp } from "./Providers";

/**
 * Startseite, von oben nach unten: was heute läuft (grosse Flyer), Kategorien, die besten Events am Wochenende.
 * Alles führt nach /entdecken mit dem passenden Filter.
 */
export default function Home({ events, demo }: { events: EventCard[]; demo: boolean }) {
  const app = useApp();
  const router = useRouter();
  const { t, lang, prefs, going } = app;
  const [q, setQ] = useState("");
  const [onb, setOnb] = useState(false);
  // Noch keine Interessen gewählt: eine Karte in der Seite lädt dazu ein (kein Fenster über der Seite)
  const askPrefs = app.ready && (!prefs || prefs.age === undefined);
  const de = lang === "de";
  const now = useNow();

  const { today, weekend, live } = useMemo(() => {
    const live = events.filter((e) => !e.cancelled);
    const day = new Map(live.map((e) => [e.id, dayOffset(e.startsAt)]));
    return {
      live,
      today: live.filter((e) => day.get(e.id)! <= 0),
      weekend: live.filter((e) => day.get(e.id)! > 0 && day.get(e.id)! < 7 && [5, 6, 0].includes(weekday(e.startsAt))),
    };
  }, [events]);
  const top = (list: EventCard[], n: number) => {
    const sc = new Map(list.map((e) => [e.id, hotScore(e, going.has(e.id) ? 1 : 0) + (isLegend(e) ? 10 : 0)]));
    return [...list].sort((a, b) => sc.get(b.id)! - sc.get(a.id)!).slice(0, n);
  };
  // Grosse Flyer: heute, sonst das Wochenende, sonst die nächsten Events
  const hero = today.length
    ? { title: t.today, list: today, href: "/entdecken?tag=0" }
    : weekend.length
      ? { title: t.we, list: weekend, href: "/entdecken?tag=we" }
      : { title: de ? "Als Nächstes" : "Coming up", list: live, href: "/entdecken?tag=all" };
  const second = hero.list === weekend ? [] : top(weekend, 4);
  const liveNow = events.filter((e) => isLive(e, now));
  const date = new Intl.DateTimeFormat(de ? "de-CH" : "en-GB", { timeZone: "Europe/Zurich", weekday: "long", day: "numeric", month: "long" }).format(new Date());

  const search = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(`/entdecken${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ""}`);
  };

  return (
    <div className="start">
      <Header />
      <main className="homeIn">
        <div>
          <p className="hDate">{date}</p>
          <h2 className="hHi">{de ? "Was geht in Zürich?" : "What’s on in Zürich?"}</h2>
        </div>

        <form className="search hSearch" onSubmit={search} role="search">
          <Search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search} aria-label={t.search} enterKeyHint="search" />
        </form>

        {hero.list.length > 0 && (
          <section aria-label={hero.title}>
            <div className="hHead">
              <h3>{hero.title}</h3>
              {liveNow.length > 0 && <Link href="/entdecken?tag=live" className="hLive"><span className="liveDot" aria-hidden="true" />{liveNow.length} live</Link>}
              <Link href={hero.href} className="hMore">{de ? "Alle" : "All"} {hero.list.length}</Link>
            </div>
            <div className="posters">
              {top(hero.list, 6).map((e, i) => (
                <Link key={e.id} href={`/events/${e.id}`} className="poster" style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}>
                  <Poster src={e.flyerUrl} cat={e.category} large eager={i === 0} />
                  <span className="pWhen">{hero.list !== today && dayShort(e.startsAt, lang) + " "}{timeOf(e.startsAt)}</span>
                  <span className="pTxt">
                    <span className="tag"><i />{t.catS[e.category]}</span>
                    <b>{tl(e.title, lang)}</b>
                    <span className="meta">{e.venue.name}</span>
                    <HotBadge event={e} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {askPrefs && (
          <section className="card obCard" aria-labelledby="h-ob">
            <h3 id="h-ob">{t.obT}</h3>
            <p>{t.obCardS}</p>
            <div className="obAct">
              <button className="act" onClick={() => app.savePrefs({ cats: prefs?.cats ?? [], genres: prefs?.genres ?? [], age: null })}>{t.obNo}</button>
              <button className="act pri" onClick={() => setOnb(true)}>{t.obYes}</button>
            </div>
          </section>
        )}

        <section aria-labelledby="h-cat">
          <div className="hHead"><h3 id="h-cat">{de ? "Worauf hast du Lust?" : "What are you into?"}</h3></div>
          <div className="tiles">
            <Link href="/entdecken?hot=1&tag=all" className="tile" style={{ "--c": "var(--hot)" } as React.CSSProperties}>
              <span aria-hidden>🔥</span><b>Hot</b><small>Ranking</small>
            </Link>
            {CATEGORIES.map((c) => {
              const n = live.filter((e) => e.category === c).length;
              return (
                <Link key={c} href={`/entdecken?kat=${c}`} className="tile" style={{ "--c": CAT_COLOR[c] } as React.CSSProperties}>
                  <span aria-hidden>{CAT_EMOJI[c]}</span><b>{t.catS[c]}</b><small>{n === 0 ? (de ? "Bald wieder" : "Back soon") : n === 1 ? t.event1 : `${n} ${t.events}`}</small>
                </Link>
              );
            })}
          </div>
        </section>

        {second.length > 0 && (
          <section aria-label={t.we}>
            <div className="hHead"><h3>{t.we}</h3><Link href="/entdecken?tag=we" className="hMore">{de ? "Alle" : "All"} {weekend.length}</Link></div>
            <div className="evs">{second.map((e) => <EventRow key={e.id} event={e} now={now} showDay />)}</div>
          </section>
        )}

        <div className="hLinks">
          <Link href="/kalender" className="act"><span aria-hidden>📅</span>{t.calendar}</Link>
          <Link href="/entdecken?gratis=1" className="act"><span aria-hidden>🆓</span>{t.free}</Link>
        </div>
        {demo && <p className="sample">{t.sample}</p>}
        <LegalLinks />
        <footer className="foot">
          {app.isAdmin ? <Link href="/admin">{de ? "Admin-Bereich" : "Admin area"}</Link> : <Link href="/admin/login">{de ? "Admin-Anmeldung" : "Admin login"}</Link>}
        </footer>
      </main>
      {onb && <Onboarding onDone={() => setOnb(false)} />}
    </div>
  );
}
