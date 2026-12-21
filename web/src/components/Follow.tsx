"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { followUser, searchUsers, setNewsletter, setUsername, unfollowUser, type FollowLists, type UserCard } from "@/lib/follow";
import { useApp } from "./Providers";

const useDe = () => useApp().lang === "de";

/** Folgen / Folge ich / Zurückfolgen */
export function FollowUserButton({ user, onChange }: { user: Pick<UserCard, "id" | "name" | "iFollow" | "followsMe">; onChange?: (iFollow: boolean) => void }) {
  const de = useDe();
  const router = useRouter();
  const { toast } = useApp();
  const [on, setOn] = useState(user.iFollow);
  const [busy, start] = useTransition();
  const flip = () =>
    start(async () => {
      if (on) {
        if (user.followsMe && !confirm(de ? `${user.name} nicht mehr folgen? Ihr seid dann keine Freunde mehr.` : `Unfollow ${user.name}? You won’t be friends any more.`)) return;
        const r = await unfollowUser(user.id);
        if (r.ok) {
          setOn(false);
          onChange?.(false);
        }
      } else {
        const r = await followUser(user.id);
        if (r.ok) {
          setOn(true);
          onChange?.(true);
          if (r.friends) toast(de ? `Ihr folgt euch jetzt gegenseitig, du und ${user.name} seid Freunde` : `You and ${user.name} are now friends`);
        } else toast(r.error === "max" ? (de ? "Du folgst schon sehr vielen Leuten." : "You follow too many people.") : de ? "Das hat nicht geklappt." : "That didn’t work.");
      }
      router.refresh();
    });
  const label = on ? (de ? "Folge ich" : "Following") : user.followsMe ? (de ? "Zurückfolgen" : "Follow back") : de ? "Folgen" : "Follow";
  return (
    <button className={on ? "act fuBtn" : "act pri fuBtn"} aria-pressed={on} disabled={busy} onClick={flip}>{label}</button>
  );
}

function PersonRow({ u }: { u: UserCard }) {
  const de = useDe();
  const inner = (
    <span className="soPerson">
      <i aria-hidden="true">{u.name.replace(/^@/, "")[0]?.toUpperCase()}</i>
      <span className="fuName"><b>{u.name}</b>
        <small>{u.username ? `@${u.username}` : ""}{u.iFollow && u.followsMe ? (de ? " · Freunde" : " · Friends") : u.followsMe ? (de ? " · folgt dir" : " · follows you") : ""}</small>
      </span>
    </span>
  );
  return (
    <div className="pfRow">
      {u.username ? <Link href={`/u/${u.username}`} className="fuLink">{inner}</Link> : inner}
      <FollowUserButton user={u} />
    </div>
  );
}

/** Eigener Benutzername (für alle, die sich vor der Registrierung mit Passwort angemeldet haben) */
export function UsernameField({ value }: { value: string | null }) {
  const de = useDe();
  const router = useRouter();
  const { toast } = useApp();
  const [u, setU] = useState(value ?? "");
  const [busy, start] = useTransition();
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await setUsername(u);
      toast(r.ok ? (de ? "Gespeichert" : "Saved") : r.error === "taken" ? (de ? "Schon vergeben" : "Already taken") : de ? "3 bis 20 Zeichen: a–z, 0–9, Punkt, Unterstrich" : "3 to 20 characters: a–z, 0–9, dot, underscore");
      router.refresh();
    });
  };
  return (
    <form className="form soName" onSubmit={save}>
      <label>{de ? "Benutzername" : "Username"}
        <input value={u} onChange={(e) => setU(e.target.value.toLowerCase().replace(/^@/, ""))} required minLength={3} maxLength={20} pattern="[a-z0-9][a-z0-9._]{2,19}" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="lena.zh" />
        <small>{de ? "Damit dich andere finden und dir folgen können." : "So others can find and follow you."}</small>
      </label>
      {u !== (value ?? "") && <button className="act pri" disabled={busy}>{de ? "Speichern" : "Save"}</button>}
    </form>
  );
}

/** Leute suchen und folgen, dazu die Listen Follower / Folge ich */
export function PeopleView({ lists }: { lists: FollowLists }) {
  const de = useDe();
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<UserCard[] | null>(null);
  const [tab, setTab] = useState<"followers" | "following">(lists.followers.some((f) => !f.iFollow) ? "followers" : "following");

  useEffect(() => {
    const s = q.trim();
    if (s.replace(/^@/, "").length < 2) {
      const t = setTimeout(() => setHits(null), 0);
      return () => clearTimeout(t);
    }
    let alive = true;
    const t = setTimeout(() => searchUsers(s).then((r) => alive && setHits(r)).catch(() => {}), 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q]);

  const list = lists[tab];
  return (
    <>
      <h3 className="pfH">{de ? "Leute finden" : "Find people"}</h3>
      <div className="form">
        <label className="fuSearch">
          <input type="search" aria-label={de ? "Leute suchen" : "Search people"} value={q} onChange={(e) => setQ(e.target.value)} placeholder={de ? "@benutzername oder Name" : "@username or name"} autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        </label>
      </div>
      {hits && (
        hits.length ? <div className="pfList">{hits.map((u) => <PersonRow key={u.id} u={u} />)}</div>
          : <p className="soHint">{de ? "Niemand gefunden. Schick deinen Einladungs-Link!" : "Nobody found. Send your invite link!"}</p>
      )}

      <div className="lang fuTabs" role="group">
        <button aria-pressed={tab === "followers"} onClick={() => setTab("followers")}>{de ? `Follower (${lists.followers.length})` : `Followers (${lists.followers.length})`}</button>
        <button aria-pressed={tab === "following"} onClick={() => setTab("following")}>{de ? `Folge ich (${lists.following.length})` : `Following (${lists.following.length})`}</button>
      </div>
      {list.length ? (
        <div className="pfList">{list.map((u) => <PersonRow key={u.id} u={u} />)}</div>
      ) : (
        <p className="soHint">{tab === "followers" ? (de ? "Noch niemand folgt dir." : "Nobody follows you yet.") : de ? "Du folgst noch niemandem. Such oben nach Freunden." : "You don’t follow anyone yet. Search above."}</p>
      )}
    </>
  );
}

/** Schalter im Profil: News per E-Mail */
export function NewsletterSwitch({ on: initial }: { on: boolean }) {
  const de = useDe();
  const { toast } = useApp();
  const [on, setOn] = useState(initial);
  const flip = async () => {
    const r = await setNewsletter(!on);
    if (r.ok) setOn(!on);
    else toast(de ? "Das hat nicht geklappt." : "That didn’t work.");
  };
  return (
    <button onClick={flip} aria-pressed={on}>
      <span><b>{de ? "News per E-Mail" : "News by email"}</b><small>{de ? "Ab und zu die besten Events in Zürich" : "The best events in Zurich now and then"}</small></span>
      <span className="pfSw" data-on={on ? "1" : "0"} aria-hidden="true" />
    </button>
  );
}
