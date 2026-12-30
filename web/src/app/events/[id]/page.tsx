import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { EventBar, GoingCount, MiniMap, ShareButton } from "@/components/Client";
import LiveBadge from "@/components/LiveBadge";
import { FriendsAtEvent, PlanWithCrew } from "@/components/Social";
import { HotBlock } from "@/components/Hot";
import { Comments, Rating } from "@/components/Feedback";
import { GuestMedia } from "@/components/GuestMedia";
import { FlyerHead } from "@/components/Flyer";
import EventRows from "@/components/EventRows";
import Lineup from "@/components/Lineup";
import { googleCalUrl } from "@/lib/calendar";
import { Bus, Chev, Clock, Pin, Route, Ticket } from "@/components/Icons";
import { getEvent, getEvents, toCard } from "@/lib/data";
import { eventLd } from "@/lib/event-ld";
import { CAT_COLOR, dict, tl } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { hasSupabase } from "@/lib/supabase/env";
import { reportLink } from "@/lib/report";
import { relatedEvents } from "@/lib/related";
import { shareMeta } from "@/lib/site";
import { dateLong, dateShort, isOver, timeOf, untilOf, weekday } from "@/lib/time";

export async function generateMetadata(props: PageProps<"/events/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const e = await getEvent(id);
  const lang = await getLang();
  if (!e) return {};
  // Flyer auch als Vorschaubild, wenn jemand den Link teilt; ohne Flyer ein Bild mit Titel, Datum und Ort
  const path = `/events/${encodeURIComponent(e.id)}`;
  const when = `${dateShort(e.startsAt, lang)}, ${timeOf(e.startsAt)} · ${e.venue.name}`;
  return shareMeta({
    title: `${tl(e.title, lang)} · Place to be`,
    description: [when, tl(e.description, lang)].filter(Boolean).join(" · "),
    path,
    lang,
    images: [e.flyerUrl || `${path}/bild`],
  });
}

export default async function EventPage(props: PageProps<"/events/[id]">) {
  const { id } = await props.params;
  const e = await getEvent(id);
  if (!e) notFound();
  const lang = await getLang();
  const t = dict(lang);
  const c = CAT_COLOR[e.category];
  const label = e.category === "party" ? t.sDJ : e.category === "concert" ? t.sLine : e.category === "run" ? t.sRun : t.sShop; // shop und popup
  const price = tl(e.price, lang);
  const wd = weekday(e.startsAt);
  const weekendNight = wd === 5 || wd === 6;
  const host = (await headers()).get("host") ?? "place-to-be-bay.vercel.app";
  const pageUrl = `${host.startsWith("localhost") ? "http" : "https"}://${host}/events/${encodeURIComponent(e.id)}`;

  const over = isOver(e.endsAt);
  const related = relatedEvents(e, await getEvents());
  const route = `https://www.google.com/maps/dir/?api=1&destination=${e.venue.lat},${e.venue.lng}`;

  return (
    <main className="page evPage" style={{ "--c": c } as React.CSSProperties}>
      {hasSupabase && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: eventLd(e, lang) }} />}
      <FlyerHead src={e.flyerUrl} source={e.flyerSource} title={tl(e.title, lang)} cat={e.category} share={<ShareButton event={e} />}>
        <span className="tag"><i />{t.cat[e.category]}{e.genres.length ? " · " + e.genres.join(", ") : ""}</span>
      </FlyerHead>
      <div className="dbody">
        {e.cancelled && <div className="banner off"><b>{t.cancelled}</b>{t.cancelledS}</div>}
        {!e.cancelled && over && <div className="banner over"><b>{t.over}</b>{t.overS}</div>}
        {!e.cancelled && !over && e.changeNote && <div className="banner chg"><b>{t.changed}</b>{e.changeNote}</div>}
        <LiveBadge event={e} />
        <h1>{tl(e.title, lang)}</h1>
        <div className="facts">
          <div className="fact"><Clock /><div><b>{dateLong(e.startsAt, lang)}</b>{timeOf(e.startsAt)} {t.until} {untilOf(e.startsAt, e.endsAt, lang)}{t.uhr}
            {!e.cancelled && !over && (
              <details className="cal">
                <summary>📅 {t.calT}</summary>
                <span className="calOpts">
                  <a className="act" href={`/events/${encodeURIComponent(e.id)}/kalender`}>{t.calApple}</a>
                  <a className="act" href={googleCalUrl(e, lang, pageUrl)} target="_blank" rel="noopener">{t.calGoogle} ↗</a>
                </span>
              </details>
            )}
          </div></div>
          <div className="fact"><Pin /><div><b>{e.venue.name}</b>{e.venue.address} · {e.venue.district}</div>
            <a className="factGo" href={route} target="_blank" rel="noopener"><Route />{t.route}</a></div>
          <div className="fact"><Ticket /><div><b>{price}</b>
            {e.ticketUrl ? (e.ticketStatus ? t.ticketL[e.ticketStatus] : "") : e.isFree ? t.noSignup : t.tickets}
          </div></div>
          {!over && <GoingCount event={e} />}
          <FriendsAtEvent eventId={e.id} />
        </div>
        <HotBlock event={e} />
        <p style={{ margin: 0 }}>{tl(e.description, lang)}</p>
        {!over && <PlanWithCrew eventId={e.id} />}

        {(e.lineup.length > 0 || e.details.length > 0) && <div className="sec">{label}</div>}
        <div className="lineup">
          <Lineup lineup={e.lineup} />
          {e.details.map((d, i) => (
            <span key={i} className="pp"><span><small>{tl(d.label, lang)}</small>{tl(d.value, lang)}</span></span>
          ))}
        </div>

        <div className="sec">{t.organizer}</div>
        <Link className="pp org" href={`/organizers/${e.organizer.slug}`}>
          <span className="av">{e.organizer.name[0]}</span>
          <span style={{ display: "grid" }}><b>{e.organizer.name}</b><span className="meta">{tl(e.organizer.about, lang)}</span></span>
          <Chev />
        </Link>

        <div className="sec">{t.place}</div>
        <MiniMap event={e} />

        {e.category === "party" && (
          <>
            <div className="sec">{t.homeT}</div>
            <div className="home">
              <Bus />
              <div>
                <b>{t.stop}: {e.venue.stop ?? e.venue.name}</b>
                {weekendNight ? t.nightWe : t.nightWk}
                <br />
                <a href={`https://www.google.com/maps/dir/?api=1&origin=${e.venue.lat},${e.venue.lng}&travelmode=transit`} target="_blank" rel="noopener">{t.conn}</a>
              </div>
            </div>
          </>
        )}

        <GuestMedia eventId={e.id} startsAt={e.startsAt} endsAt={e.endsAt} />
        <Rating eventId={e.id} startsAt={e.startsAt} />
        <Comments eventId={e.id} />

        {related.length > 0 && (
          <>
            <div className="sec">{t.related}</div>
            <EventRows events={related.map(toCard)} />
          </>
        )}

        <Link className="reportLink" href={reportLink(e.flyerUrl ? "flyer" : "event", e.id, `/events/${e.id}`)}>
          {lang === "de" ? "Fehler, Flyer oder Inhalt melden" : "Report a mistake, flyer or content"}
        </Link>
      </div>
      <EventBar event={e} over={over} />
    </main>
  );
}
