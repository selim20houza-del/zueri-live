"use client";
import { ageFit, ageRange, eventPull, hasHot, hotLevel, hotScore, isLegend, topArtist, type AgeFit } from "@/lib/hot";
import type { Dict } from "@/lib/i18n";
import type { EventCard, EventItem } from "@/lib/types";
import { Flame } from "./Icons";
import { useApp } from "./Providers";

export const Flames = ({ level, size = 14 }: { level: number; size?: number }) => (
  <span className={"flames" + (level >= 4 ? " cult" : "")} aria-hidden="true">
    {[1, 2, 3, 4].map((i) => <Flame key={i} size={size} on={level >= i} />)}
  </span>
);

const fitText = (fit: AgeFit, t: Dict) =>
  fit === "good" ? t.fitGood : fit === "ok" ? t.fitOk : fit === "no" ? t.fitNo : fit === "older" ? t.fitOlder : fit === "younger" ? t.fitYounger : null;

/** Kompakte Zeile auf der Event-Karte: Flammen, Andrang, Altersgruppe, Passt zu dir */
export function HotLine({ event }: { event: EventCard }) {
  const { t, prefs, going } = useApp();
  const score = hotScore(event, going.has(event.id) ? 1 : 0);
  const lvl = hotLevel(score, isLegend(event));
  const ages = ageRange(event);
  const fit = ageFit(event, prefs?.age);
  const show = hasHot(event, score);
  if (!show && !ages && fit !== "no") return null;
  return (
    <div className="hotline" title={t.hotL[lvl]}>
      {show && <><Flames level={lvl} /><span className="hl">{t.crowdL[event.crowd ?? Math.round(eventPull(event) ?? 0)] || t.hotL[lvl]}</span></>}
      {ages && <span>{ages} {t.yrs}</span>}
      {(event.ticketStatus === "few_left" || event.ticketStatus === "sold_out") && <b className="fit no">{t.ticketL[event.ticketStatus]}</b>}
      {fit === "good" && <b className="fit">{t.fitGood}</b>}
      {fit === "no" && <b className="fit no">{t.entry} {event.minAge}</b>}
    </div>
  );
}

/** Block auf der Detailseite */
export function HotBlock({ event }: { event: EventItem }) {
  const { t, prefs, going } = useApp();
  const score = hotScore(event, going.has(event.id) ? 1 : 0);
  const lvl = hotLevel(score, isLegend(event));
  const ages = ageRange(event);
  const fit = fitText(ageFit(event, prefs?.age), t);
  const show = hasHot(event, score);
  const dj = topArtist(event);
  return (
    <div className={"hotbox" + (lvl === 4 ? " cult" : "")}>
      <div className="hothead">
        <Flames level={show ? lvl : 0} size={20} />
        <b>{t.hotT}: {show ? t.hotL[lvl] : t.noCrowd}</b>
        {show && <span className="score">{score}<small>/100</small></span>}
      </div>
      {show && <div className="bar" aria-hidden="true"><i style={{ width: score + "%" }} /></div>}
      <ul>
        {event.crowd && <li><b>{t.crowdL[event.crowd]}</b> · {t.crowdS[event.crowd]}</li>}
        {lvl === 4 && <li className="legendTxt">{t.legendS}</li>}
        {event.organizer.pull && event.organizer.pull >= 3 && <li><b>{event.organizer.name}</b> · {t.pullL[event.organizer.pull]}</li>}
        {dj?.pull && dj.pull >= 3 && <li><b>{dj.name}</b> · {t.djPullL[dj.pull]}</li>}
        {event.ticketStatus && <li>{t.buy}: <b>{t.ticketL[event.ticketStatus]}</b></li>}
        {event.buzz && event.buzz >= 3 && <li>{t.buzzL[event.buzz]}</li>}
        {ages && <li>{t.ageCrowd} <b>{ages} {t.years}</b></li>}
        {event.minAge ? <li>{t.entry} <b>{event.minAge}</b></li> : null}
        {fit && <li className={"fit" + (fit === t.fitNo ? " no" : "")}>{fit}</li>}
      </ul>
      <small className="why">{t.hotWhy}</small>
    </div>
  );
}
