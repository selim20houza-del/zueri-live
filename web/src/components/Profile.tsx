import { toCard } from "@/lib/data";
import { CAT_COLOR, dict } from "@/lib/i18n";
import type { EventItem, Lang } from "@/lib/types";
import { FollowButton } from "./Client";
import BackButton from "./BackButton";
import EventRows from "./EventRows";

type Props = {
  lang: Lang;
  name: string;
  subtitle: string;
  /** Zusatz unter dem Namen, z. B. Bewertung des Veranstalters */
  extra?: React.ReactNode;
  about: string;
  round: boolean;
  target: string;
  links: { label: string; href: string | null }[];
  events: EventItem[];
};

export default function Profile({ lang, name, subtitle, extra, about, round, target, links, events }: Props) {
  const t = dict(lang);
  const c = events[0] ? CAT_COLOR[events[0].category] : "#d4ff3a";
  return (
    <main className="page" style={{ "--c": c } as React.CSSProperties}>
      <div className="dhead">
        <span className="noPic" aria-hidden="true" />
        <BackButton label={t.back} />
      </div>
      <div className="dbody">
        <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12 }}>
          <div className="av" style={{ width: 64, height: 64, fontSize: 26, borderRadius: round ? "50%" : 16 }}>{name[0]}</div>
          <div>
            <h1 style={{ margin: 0 }}>{name}</h1>
            <div className="meta">{subtitle}</div>
          </div>
        </div>
        {extra}
        {about && <p style={{ margin: "0 0 16px" }}>{about}</p>}
        <FollowButton target={target} color={c} />
        <div className="links">
          {links.filter((l) => l.href).map((l) => (
            <a key={l.label} className="act" href={l.href!} target="_blank" rel="noopener">{l.label}</a>
          ))}
        </div>
        <div className="sec">{t.upcoming}</div>
        {events.length === 0 && <p className="meta">{t.none}</p>}
        <EventRows events={events.map(toCard)} />
      </div>
    </main>
  );
}

/** Aus "@handle" oder einer URL einen Link machen */
export const igUrl = (h?: string | null) => (h ? (h.startsWith("http") ? h : `https://instagram.com/${h.replace(/^@/, "")}`) : null);
