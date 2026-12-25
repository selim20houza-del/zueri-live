"use client";
import { ageFit, ageRange, eventPull, hasHot, hotLevel, hotScore, isLegend, topArtist, type AgeFit } from "@/lib/hot";
import type { Dict } from "@/lib/i18n";
import type { EventCard, EventItem } from "@/lib/types";
import { Chev, Flame } from "./Icons";
import { useApp } from "./Providers";

export const Flames = ({ level, size = 14 }: { level: number; size?: number }) => (
  <span className={"flames" + (level >= 4 ? " cult" : "")} aria-hidden="true">
    {[1, 2, 3, 4].map((i) => <Flame key={i} size={size} on={level >= i} />)}
  </span>
);

const fitText = (fit: AgeFit, t: Dict) =>
  fit === "good" ? t.fitGood : fit === "ok" ? t.fitOk : fit === "no" ? t.fitNo : fit === "older" ? t.fitOlder : fit === "younger" ? t.fitYounger : null;

/** Kürzeste Form für Karten: Flammen mit einem Wort, dazu nur Warnungen, die man kennen muss */
export function HotBadge({ event }: { event: EventCard }) {
  const { t, prefs, going } = useApp();
  const score = hotScore(event, going.has(event.id) ? 1 : 0);
  const lvl = hotLevel(score, isLegend(event));
  const show = hasHot(event, score);
  const scarce = event.ticketStatus === "few_left" || event.ticketStatus === "sold_out" ? t.ticketL[event.ticketStatus] : null;
  const tooYoung = ageFit(event, prefs?.age) === "no";
  if (!show && !scarce && !tooYoung) return null;
  return (
    <span className="hotline">
      {show && <><Flames level={lvl} /><span className="hl">{t.crowdL[event.crowd ?? Math.round(eventPull(event) ?? 0)] || t.hotL[lvl]}</span></>}
      {scarce ? <b className="fit no">{scarce}</b> : tooYoung ? <b className="fit no">{t.entry} {event.minAge}</b> : null}
    </span>
  );
}

/** Einschätzung auf der Detailseite: eine Zeile, die Begründung klappt beim Antippen auf */
export function HotBlock({ event }: { event: EventItem }) {
  const { t, prefs, going } = useApp();
  const score = hotScore(event, going.has(event.id) ? 1 : 0);
  const lvl = hotLevel(score, isLegend(event));
  const ages = ageRange(event);
  const fit = fitText(ageFit(event, prefs?.age), t);
  const show = hasHot(event, score);
  const dj = topArtist(event);
  const sum = [event.crowd && t.crowdL[event.crowd], ages && `${ages} ${t.years}`, fit].filter(Boolean).join(" · ");
  return (
    <details className={"hotbox" + (lvl === 4 ? " cult" : "")}>
      <summary>
        <Flames level={show ? lvl : 0} size={18} />
        <span><b>{show ? t.hotL[lvl] : t.noCrowd}</b>{sum && <small>{sum}</small>}</span>
        <Chev />
      </summary>
      {show && <div className="bar" aria-hidden="true"><i style={{ width: score + "%" }} /></div>}
      <ul>
        {show && <li>{t.hotT}: <b>{score}/100</b></li>}
        {event.crowd && <li><b>{t.crowdL[event.crowd]}</b> · {t.crowdS[event.crowd]}</li>}
        {lvl === 4 && <li className="legendTxt">{t.legendS}</li>}
        {event.organizer.pull && event.organizer.pull >= 3 && <li><b>{event.organizer.name}</b> · {t.pullL[event.organizer.pull]}</li>}
        {dj?.pull && dj.pull >= 3 && <li><b>{dj.name}</b> · {t.djPullL[dj.pull]}</li>}
        {event.ticketStatus && <li>{t.buy}: <b>{t.ticketL[event.ticketStatus]}</b></li>}
        {event.buzz && event.buzz >= 3 && <li>{t.buzzL[event.buzz]}</li>}
        {ages && <li>{t.ageCrowd} <b>{ages} {t.years}</b></li>}
      </ul>
      <small className="why">{t.hotWhy}</small>
    </details>
  );
}
