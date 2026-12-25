"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CAT_COLOR, tl } from "@/lib/i18n";
import { addDays, timeOf, zurichDay } from "@/lib/time";
import { CATEGORIES, type Category, type EventCard } from "@/lib/types";
import { HotLine } from "./Hot";
import { useApp } from "./Providers";

/* Monats-Kalender (Wunsch des Gründers, 21. Dez.): pro Tag die Anzahl Events, Tag antippen zeigt die Liste.
   Ein Event zählt an dem Tag, an dem es beginnt (Zürcher Zeit). Bis 3 Monate voraus. */

const pad = (n: number) => String(n).padStart(2, "0");
/** Wochentag 0 = Mo … 6 = So für YYYY-MM-DD */
const dow = (day: string) => (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7;
const monthKey = (day: string) => day.slice(0, 7);
const addMonths = (ym: string, n: number) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
};

export default function CalendarView({ events, initialDay, demo }: { events: EventCard[]; initialDay: string | null; demo: boolean }) {
  const { t, lang, favs, going } = useApp();
  const de = lang === "de";
  const loc = de ? "de-CH" : "en-GB";
  const [today] = useState(() => zurichDay());
  const lastMonth = addMonths(monthKey(today), 2);
  const start = initialDay && initialDay >= today && monthKey(initialDay) <= lastMonth ? initialDay : today;
  const [month, setMonth] = useState(monthKey(start));
  const [sel, setSel] = useState(start);
  const [cat, setCat] = useState<Category | null>(null);

  // Events pro Tag (gefiltert nach Kategorie, abgesagte nicht mitgezählt)
  const byDay = useMemo(() => {
    const m = new Map<string, EventCard[]>();
    for (const e of events) {
      if (e.cancelled || (cat && e.category !== cat)) continue;
      const d = zurichDay(new Date(e.startsAt));
      if (!m.has(d)) m.set(d, []);
      m.get(d)!.push(e);
    }
    return m;
  }, [events, cat]);

  const first = `${month}-01`;
  const lead = dow(first);
  const cells: (string | null)[] = Array.from({ length: lead }, () => null);
  for (let d = first; monthKey(d) === month; d = addDays(d, 1)) cells.push(d);
  while (cells.length % 7) cells.push(null);
  const max = Math.max(1, ...cells.map((d) => (d ? byDay.get(d)?.length ?? 0 : 0)));

  const title = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(first + "T12:00:00Z"));
  const wk = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(loc, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 5 + i))).replace(".", "").slice(0, 2),
  );
  const selList = [...(byDay.get(sel) ?? [])].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const selLabel = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(sel + "T12:00:00Z"));
  const monthTotal = cells.reduce((n, d) => n + (d && d >= today ? byDay.get(d)?.length ?? 0 : 0), 0);

  const pick = (d: string) => {
    setSel(d);
    history.replaceState(null, "", `/kalender?tag=${d}`);
  };

  return (
    <div className="page dbody kal">
      <h2>{de ? "Kalender" : "Calendar"}</h2>
      <p className="meta" style={{ marginTop: -6 }}>{de ? "Wie viel läuft an welchem Tag? Tipp auf einen Tag." : "How much is on each day? Tap a day."}</p>

      <div className="row kalCats" role="group" aria-label={de ? "Kategorie" : "Category"}>
        <button className="chip" aria-pressed={cat === null} onClick={() => setCat(null)}>{t.all}</button>
        {CATEGORIES.map((c) => (
          <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(cat === c ? null : c)} style={{ "--c": CAT_COLOR[c] } as React.CSSProperties}>{t.cat[c]}</button>
        ))}
      </div>

      <div className="kalBox">
        <div className="kalHead">
          <button className="kalNav" onClick={() => setMonth(addMonths(month, -1))} disabled={month <= monthKey(today)} aria-label={de ? "Voriger Monat" : "Previous month"}>‹</button>
          <span><b>{title}</b><small>{monthTotal} {monthTotal === 1 ? "Event" : "Events"}</small></span>
          <button className="kalNav" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= lastMonth} aria-label={de ? "Nächster Monat" : "Next month"}>›</button>
        </div>
        <div className="kalGrid" role="grid">
          {wk.map((w, i) => <span key={i} className="kalWd" aria-hidden="true">{w}</span>)}
          {cells.map((d, i) => {
            if (!d) return <span key={i} />;
            const n = byDay.get(d)?.length ?? 0;
            const past = d < today;
            const mine = (byDay.get(d) ?? []).some((e) => favs.has(e.id) || going.has(e.id));
            const cats = [...new Set((byDay.get(d) ?? []).map((e) => e.category))].slice(0, 3);
            return (
              <button key={d} className="kalDay" disabled={past} aria-pressed={sel === d} data-today={d === today ? "1" : "0"}
                onClick={() => pick(d)} aria-label={`${d}: ${n} Events`}
                style={{ "--heat": past || !n ? 0 : 0.18 + 0.6 * (n / max) } as React.CSSProperties}>
                <span className="kalN">{Number(d.slice(8))}</span>
                {!past && n > 0 && <span className="kalC">{n}</span>}
                {!past && cats.length > 0 && (
                  <span className="kalDots" aria-hidden="true">{cats.map((c) => <i key={c} style={{ background: CAT_COLOR[c] }} />)}</span>
                )}
                {mine && !past && <span className="kalMine" aria-hidden="true">♥</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="sec">{selLabel} · {selList.length} {selList.length === 1 ? "Event" : "Events"}</div>
      {selList.length === 0 && <p className="meta">{de ? "Für diesen Tag ist noch nichts eingetragen. Schau später nochmals rein." : "Nothing listed for this day yet. Check back later."}</p>}
      <div className="kalList">
        {selList.map((e) => (
          <Link key={e.id} href={`/events/${e.id}`} className="kalEv" style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}>
            <span className="kalT">{timeOf(e.startsAt)}</span>
            <span className="kalB">
              <span className="tag"><i />{t.cat[e.category]}{e.genres.length ? " · " + e.genres.slice(0, 2).join(", ") : ""}</span>
              <b>{tl(e.title, lang)}</b>
              <span className="meta">{e.venue.name}{favs.has(e.id) || going.has(e.id) ? (de ? " · ♥ auf deiner Liste" : " · ♥ on your list") : ""}</span>
              <HotLine event={e} />
            </span>
          </Link>
        ))}
      </div>
      {demo && <p className="sample">{t.sample}</p>}
    </div>
  );
}
