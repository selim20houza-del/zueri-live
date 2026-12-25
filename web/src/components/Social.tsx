"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";
import { friendLine } from "@/lib/friends";
import { CAT_COLOR, tl } from "@/lib/i18n";
import {
  acceptFriend, createCrew, getCrews, joinCrew, leaveCrew, planEvent, removeFriend, removePlan, setName, votePlan,
  type Crew, type CrewShort, type Me, type Person, type Vote,
} from "@/lib/social";
import { dayShort, timeOf } from "@/lib/time";
import type { EventItem } from "@/lib/types";
import { Chev, People, Share } from "./Icons";
import { UsernameField } from "./Follow";
import { InstagramField } from "./GuestMedia";
import { useApp } from "./Providers";

const useDe = () => useApp().lang === "de";
/** Adresse der Seite erst im Browser lesen (sonst passt das Server-HTML nicht zum Browser) */
const noop = () => () => {};
const useOrigin = () => useSyncExternalStore(noop, () => window.location.origin, () => "");

/* ---------- Kleinteile ---------- */

/** Bitte zuerst anmelden (mit Rückweg zur Einladung) */
export function NeedLogin({ text, next }: { text: string; next?: string }) {
  const de = useDe();
  return (
    <div className="card soLogin">
      <span>{text}</span>
      <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="act pri">{de ? "Anmelden" : "Log in"}</Link>
      <small>{de ? "Noch kein Konto? Das geht in einer Minute, mit Bestätigungs-Mail." : "No account yet? Takes a minute, with a confirmation email."}</small>
    </div>
  );
}

/** Link teilen: Teilen-Menü des Handys, WhatsApp oder kopieren */
export function ShareLink({ url, text }: { url: string; text: string }) {
  const de = useDe();
  const { toast } = useApp();
  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {}
    } else copy();
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast(de ? "Link kopiert" : "Link copied");
    } catch {
      toast(url);
    }
  };
  return (
    <div className="soShare">
      <code>{url.replace(/^https?:\/\//, "")}</code>
      <div className="soShareBtns">
        <button className="act pri" onClick={share}><Share />{de ? "Teilen" : "Share"}</button>
        <a className="act" href={`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`} target="_blank" rel="noopener">WhatsApp</a>
        <button className="act" onClick={copy}>{de ? "Kopieren" : "Copy"}</button>
      </div>
    </div>
  );
}

function NameField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const de = useDe();
  return (
    <label>
      {de ? "Dein Name" : "Your name"}
      <input value={value} onChange={(e) => onChange(e.target.value)} maxLength={30} autoComplete="given-name" placeholder={de ? "z. B. Lena" : "e.g. Lena"} required minLength={2} />
      <small>{de ? "So sehen dich deine Freunde und Crews." : "This is how friends and crews see you."}</small>
    </label>
  );
}

/* ---------- Freunde ---------- */

/** Eigene Angaben (Benutzername, Name, Instagram). Zugeklappt, sobald Name und Benutzername stehen. */
export function MyDetails({ me, username, instagram }: { me: Me; username: string | null; instagram: string | null }) {
  const de = useDe();
  const router = useRouter();
  const { toast } = useApp();
  const [name, setN] = useState(me.name ?? "");
  const [busy, start] = useTransition();
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await setName(name);
      toast(r.ok ? (de ? "Gespeichert" : "Saved") : de ? "Mindestens 2 Zeichen" : "At least 2 characters");
      router.refresh();
    });
  };
  return (
    <details className="card soMe" open={!me.name || !username}>
      <summary>
        <span><b>{de ? "Deine Angaben" : "Your details"}</b><small>{[me.name, username && `@${username}`].filter(Boolean).join(" · ") || (de ? "Noch nicht ausgefüllt" : "Not filled in yet")}</small></span>
        <Chev />
      </summary>
      <UsernameField value={username} />
      <form className="form soName" onSubmit={save}>
        <NameField value={name} onChange={setN} />
        {name.trim() !== (me.name ?? "") && <button className="act pri" disabled={busy}>{de ? "Speichern" : "Save"}</button>}
      </form>
      <InstagramField value={instagram} />
    </details>
  );
}

export function FriendsView({ me, friends }: { me: Me; friends: Person[] }) {
  const de = useDe();
  const router = useRouter();
  const [busy, start] = useTransition();
  const url = `${useOrigin()}/f/${me.code}`;

  const remove = (p: Person) => {
    if (!confirm(de ? `${p.name} als Freund entfernen?` : `Remove ${p.name} as a friend?`)) return;
    start(async () => {
      await removeFriend(p.id);
      router.refresh();
    });
  };

  return (
    <>
      <h3 className="pfH">{de ? "Freunde einladen" : "Invite friends"}</h3>
      {me.name ? (
        <>
          <p className="soHint">{de
            ? "Schick deinen Link an Freunde. Wer ihn öffnet und annimmt, ist mit dir befreundet."
            : "Send your link to friends. Whoever opens and accepts it becomes your friend."}</p>
          <ShareLink url={url} text={de ? `${me.name} lädt dich zu Place to be ein: Schau, wo wir hingehen.` : `${me.name} invites you to Place to be.`} />
        </>
      ) : (
        <p className="soHint">{de ? "Gib zuerst oben deinen Namen ein, dann bekommst du deinen Einladungs-Link." : "Enter your name first to get your invite link."}</p>
      )}

      <h3 className="pfH">{de ? `Deine Freunde (${friends.length})` : `Your friends (${friends.length})`}</h3>
      {friends.length ? (
        <div className="pfList">
          {friends.map((p) => (
            <div key={p.id} className="pfRow">
              <span className="soPerson"><i aria-hidden="true">{p.name[0]?.toUpperCase()}</i><b>{p.name}</b>
                {p.instagram && <a className="igLink" href={`https://instagram.com/${p.instagram}`} target="_blank" rel="noopener">@{p.instagram}</a>}
              </span>
              <button className="linkbtn soRemove" disabled={busy} onClick={() => remove(p)}>{de ? "Entfernen" : "Remove"}</button>
            </div>
          ))}
        </div>
      ) : (
        <p className="soHint">{de ? "Noch keine Freunde. Teil deinen Link!" : "No friends yet. Share your link!"}</p>
      )}
      <p className="soPriv">{de
        ? "🔒 Deine Freunde sehen, bei welchen Events du «Ich gehe hin» gedrückt hast. Deine Merkliste bleibt privat."
        : "🔒 Friends see the events you’re going to. Your saved list stays private."}</p>
    </>
  );
}

export function InviteAccept({ code, inviter, myName }: { code: string; inviter: Person; myName: string | null }) {
  const de = useDe();
  const router = useRouter();
  const [name, setN] = useState(myName ?? "");
  const [err, setErr] = useState(false);
  const [busy, start] = useTransition();
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await acceptFriend(code, myName ? undefined : name);
      if (r.ok) router.push("/freunde");
      else setErr(true);
    });
  };
  return (
    <form className="form" onSubmit={go}>
      {err && <div className="note err" role="alert">{de ? "Das hat nicht geklappt. Bitte versuch es nochmals." : "That didn’t work. Please try again."}</div>}
      {!myName && <NameField value={name} onChange={setN} />}
      <button className="act pri" disabled={busy}>{de ? `Mit ${inviter.name} befreunden` : `Add ${inviter.name} as a friend`}</button>
    </form>
  );
}

/** Auf der Event-Seite: welche Freunde hingehen */
export function FriendsAtEvent({ eventId }: { eventId: string }) {
  const { friends, lang } = useApp();
  const names = friends[eventId];
  if (!names?.length) return null;
  return (
    <div className="fact soFriends">
      <People />
      <div><b>{friendLine(names, lang)}</b>{names.length > 2 ? names.join(", ") : lang === "de" ? "Aus deiner Freundesliste" : "From your friends"}</div>
    </div>
  );
}

/* ---------- Crews ---------- */

export function CrewList({ crews }: { crews: CrewShort[] }) {
  const de = useDe();
  const router = useRouter();
  const [name, setN] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const create = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await createCrew(name);
      if (r.id) router.push(`/crews/${r.id}`);
      else setErr(r.error === "max" ? (de ? "Du bist schon in sehr vielen Crews." : "You’re in too many crews.") : de ? "Das hat nicht geklappt." : "That didn’t work.");
    });
  };
  return (
    <>
      {crews.length > 0 && (
        <div className="pfList">
          {crews.map((c) => (
            <Link key={c.id} href={`/crews/${c.id}`}>
              <span><b>{c.name}</b><small>
                {c.members} {de ? (c.members === 1 ? "Person" : "Personen") : c.members === 1 ? "person" : "people"}
                {c.planned.length > 0 && ` · ${c.planned.length} ${de ? "geplant" : "planned"}`}
              </small></span>
              <Chev />
            </Link>
          ))}
        </div>
      )}
      <h3 className="pfH">{de ? "Neue Crew" : "New crew"}</h3>
      <form className="form" onSubmit={create}>
        {err && <div className="note err" role="alert">{err}</div>}
        <label>
          {de ? "Name der Crew" : "Crew name"}
          <input value={name} onChange={(e) => setN(e.target.value)} maxLength={40} required placeholder={de ? "z. B. Techno-Gang, Laufgruppe" : "e.g. Techno gang"} />
        </label>
        <button className="act pri" disabled={busy}>{de ? "Crew erstellen" : "Create crew"}</button>
      </form>
    </>
  );
}

const VOTES: [Vote, string, string][] = [
  ["ja", "Dabei", "I’m in"],
  ["vielleicht", "Vielleicht", "Maybe"],
  ["nein", "Nein", "No"],
];

export function CrewView({ crew, me, events }: { crew: Crew; me: string; events: Record<string, EventItem> }) {
  const de = useDe();
  const { lang } = useApp();
  const router = useRouter();
  const [busy, start] = useTransition();
  const url = `${useOrigin()}/c/${crew.code}`;
  const nameOf = (id: string) => crew.members.find((m) => m.id === id)?.name ?? (de ? "Ehemalig" : "Former member");
  const plans = crew.plans
    .filter((p) => events[p.eventId])
    .sort((a, b) => events[a.eventId].startsAt.localeCompare(events[b.eventId].startsAt));

  const vote = (planId: string, v: Vote) => start(async () => { await votePlan(planId, v); router.refresh(); });
  const drop = (planId: string) => {
    if (!confirm(de ? "Event aus der Crew entfernen?" : "Remove this event from the crew?")) return;
    start(async () => { await removePlan(planId); router.refresh(); });
  };
  const leave = () => {
    if (!confirm(de ? `Crew «${crew.name}» verlassen?` : `Leave crew “${crew.name}”?`)) return;
    start(async () => { await leaveCrew(crew.id); router.push("/crews"); });
  };

  return (
    <>
      <div className="soMembers">
        {crew.members.map((m) => (
          <span key={m.id} className="soPerson"><i aria-hidden="true">{m.name[0]?.toUpperCase()}</i>{m.id === me ? (de ? "Du" : "You") : m.name}</span>
        ))}
      </div>

      <h3 className="pfH">{de ? "Geplant" : "Planned"}</h3>
      {plans.length ? (
        <div className="soPlans">
          {plans.map((p) => {
            const e = events[p.eventId];
            const mine = p.votes.find((v) => v.userId === me)?.vote;
            const by = (v: Vote) => p.votes.filter((x) => x.vote === v).map((x) => (x.userId === me ? (de ? "du" : "you") : nameOf(x.userId)));
            const yes = by("ja");
            const maybe = by("vielleicht");
            return (
              <div key={p.id} className="soPlan" style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}>
                <Link href={`/events/${e.id}`} className="soPlanEv">
                  <span className="tag"><i />{dayShort(e.startsAt, lang)} · {timeOf(e.startsAt)}</span>
                  <b>{tl(e.title, lang)}</b>
                  <small>{e.venue.name}</small>
                </Link>
                <div className="soCount">
                  <b>{yes.length} {de ? "dabei" : "in"}</b>{yes.length > 0 && `: ${yes.join(", ")}`}
                  {maybe.length > 0 && <><br />{maybe.length} {de ? "vielleicht" : "maybe"}: {maybe.join(", ")}</>}
                </div>
                <div className="soVote" role="group" aria-label={de ? "Kommst du mit?" : "Are you in?"}>
                  {VOTES.map(([v, d, en]) => (
                    <button key={v} className="chip" data-v={v} aria-pressed={mine === v} disabled={busy} onClick={() => vote(p.id, v)}>{de ? d : en}</button>
                  ))}
                  <button className="linkbtn soRemove" disabled={busy} onClick={() => drop(p.id)} aria-label={de ? "Entfernen" : "Remove"}>✕</button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="soHint">{de
          ? "Noch nichts geplant. Öffne ein Event und tippe auf «Mit Crew planen»."
          : "Nothing planned yet. Open an event and tap “Plan with crew”."}</p>
      )}
      <Link href="/entdecken" className="act soFind">{de ? "Events durchstöbern" : "Browse events"}</Link>

      <h3 className="pfH">{de ? "Leute einladen" : "Invite people"}</h3>
      <ShareLink url={url} text={de ? `Komm in unsere Crew «${crew.name}» auf Place to be:` : `Join our crew “${crew.name}” on Place to be:`} />

      <button className="act pfOut" disabled={busy} onClick={leave}>{de ? "Crew verlassen" : "Leave crew"}</button>
      <p className="soPriv">{de
        ? "🔒 Nur Mitglieder sehen die Crew und wer wohin mitkommt."
        : "🔒 Only members can see the crew and who’s coming."}</p>
    </>
  );
}

export function CrewJoin({ code, crewName, myName }: { code: string; crewName: string; myName: string | null }) {
  const de = useDe();
  const router = useRouter();
  const [name, setN] = useState(myName ?? "");
  const [err, setErr] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await joinCrew(code, myName ? undefined : name);
      if (r.id) router.push(`/crews/${r.id}`);
      else setErr(r.error === "full" ? (de ? "Diese Crew ist voll." : "This crew is full.") : de ? "Das hat nicht geklappt." : "That didn’t work.");
    });
  };
  return (
    <form className="form" onSubmit={go}>
      {err && <div className="note err" role="alert">{err}</div>}
      {!myName && <NameField value={name} onChange={setN} />}
      <button className="act pri" disabled={busy}>{de ? `«${crewName}» beitreten` : `Join “${crewName}”`}</button>
    </form>
  );
}

/** Knopf auf der Event-Seite: Event in einer Crew vorschlagen */
export function PlanWithCrew({ eventId }: { eventId: string }) {
  const de = useDe();
  const { userId, toast } = useApp();
  const [crews, setCrews] = useState<CrewShort[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, start] = useTransition();
  if (!userId) return null;

  const openIt = () => {
    setOpen(!open);
    if (!crews) start(async () => setCrews(await getCrews()));
  };
  const plan = (c: CrewShort) =>
    start(async () => {
      const r = await planEvent(c.id, eventId);
      if (r.ok) {
        toast(de ? `In «${c.name}» vorgeschlagen` : `Suggested in “${c.name}”`);
        setCrews((cs) => cs?.map((x) => (x.id === c.id ? { ...x, planned: [...x.planned, eventId] } : x)) ?? null);
        setOpen(false);
      } else toast(de ? "Das hat nicht geklappt" : "That didn’t work");
    });

  return (
    <div className="soPlanWith">
      <button className="act" aria-expanded={open} onClick={openIt}><People />{de ? "Mit Crew planen" : "Plan with crew"}</button>
      {open && (
        <div className="pfList soPick">
          {crews === null ? (
            <div className="pfRow"><small>{de ? "Lädt …" : "Loading …"}</small></div>
          ) : crews.length === 0 ? (
            <Link href="/crews"><span><b>{de ? "Erste Crew erstellen" : "Create your first crew"}</b><small>{de ? "Gruppe mit Freunden, die zusammen ausgehen" : "A group of friends who go out together"}</small></span><Chev /></Link>
          ) : (
            crews.map((c) =>
              c.planned.includes(eventId) ? (
                <Link key={c.id} href={`/crews/${c.id}`}><span><b>{c.name}</b><small>{de ? "✓ Schon geplant, zur Abstimmung" : "✓ Already planned, see votes"}</small></span><Chev /></Link>
              ) : (
                <button key={c.id} disabled={busy} onClick={() => plan(c)}><span><b>{c.name}</b><small>{de ? "Hier vorschlagen" : "Suggest here"}</small></span><Chev /></button>
              ),
            )
          )}
        </div>
      )}
    </div>
  );
}
