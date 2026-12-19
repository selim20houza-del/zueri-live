"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { People } from "./Icons";
import { useApp } from "./Providers";

/* Freunde: sehen, welche Freunde zu einem Event gehen (Idee von Mapin). Daten: Migration 0016_friends.sql.
   Fehlt die Migration noch, bleiben die Blöcke leer. */

/** «Lena, Tim und 2 weitere» */
export function namesLine(names: string[], and: string, more: string) {
  if (names.length <= 2) return names.join(` ${and} `);
  return `${names.slice(0, 2).join(", ")} ${and} ${names.length - 2} ${more}`;
}

/** Auf der Event-Seite: welche Freunde hingehen */
export function FriendsGoing({ eventId }: { eventId: string }) {
  const { t, friendsGoing } = useApp();
  const names = friendsGoing.get(eventId);
  if (!names?.length) return null;
  return (
    <div className="fact frGoing">
      <span className="frAvs" aria-hidden="true">
        {names.slice(0, 3).map((n, i) => <span key={i} className="av">{n[0]?.toUpperCase()}</span>)}
      </span>
      <div><b>{t.frGo}</b>{namesLine(names, t.frAnd, t.frMore)}</div>
    </div>
  );
}

const linkFor = (code: string) => `${window.location.origin}/freunde/${code}`;

/** Im Profil: eigener Name, Einladungs-Link und Freundesliste */
export function FriendsCard() {
  const { t, userId, toast, refreshFriends } = useApp();
  const sb = supabaseBrowser();
  const [me, setMe] = useState<{ name: string; code: string } | null>(null);
  const [name, setName] = useState("");
  const [list, setList] = useState<{ id: string; name: string }[]>([]);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    if (!sb || !userId) return;
    let alive = true;
    (async () => {
      const p = await sb.from("profiles").select("name, invite_code").eq("id", userId).maybeSingle();
      if (!alive || p.error || !p.data?.invite_code) return;
      setMe({ name: p.data.name ?? "", code: p.data.invite_code });
      setName((n) => n || (p.data.name ?? ""));
      const f = await sb.rpc("my_friends");
      if (alive && !f.error) setList((f.data ?? []) as { id: string; name: string }[]);
    })();
    return () => {
      alive = false;
    };
  }, [sb, userId, rev]);

  if (!sb) return null;
  if (!userId) {
    return (
      <>
        <h3 className="pfH">{t.frT}</h3>
        <div className="card pfLogin">
          <span>{t.frLogin}</span>
          <Link href="/login" className="act pri">{t.login}</Link>
        </div>
      </>
    );
  }
  if (!me) return null;

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim().slice(0, 40);
    if (!n) return;
    const { error } = await sb.from("profiles").update({ name: n }).eq("id", userId);
    if (error) return toast(t.cmErr);
    try {
      localStorage.setItem("ze-name", n);
    } catch {}
    setMe({ ...me, name: n });
    toast(t.frSaved);
  };
  const share = async () => {
    const url = linkFor(me.code);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Place to be", text: t.frShareTxt, url });
        return;
      } catch {
        return; // abgebrochen
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast(t.frCopied);
    } catch {
      window.prompt(t.frLink, url);
    }
  };
  const remove = async (id: string) => {
    const { error } = await sb.rpc("remove_friend", { p_friend: id });
    if (error) return toast(t.cmErr);
    setList((l) => l.filter((f) => f.id !== id));
    refreshFriends();
    toast(t.frRemoved);
  };
  const newLink = async () => {
    const { error } = await sb.rpc("new_invite_code");
    if (!error) setRev((r) => r + 1);
  };

  return (
    <>
      <h3 className="pfH">{t.frT}{list.length ? ` · ${list.length}` : ""}</h3>
      <div className="card frCard">
        <p className="meta" style={{ margin: 0 }}>{t.frS}</p>
        <form className="frName" onSubmit={saveName}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.frName} aria-label={t.frName} maxLength={40} autoComplete="nickname" />
          <button className="act" disabled={!name.trim() || name.trim() === me.name}>{t.frSave}</button>
        </form>
        {me.name ? (
          <>
            <button className="act pri" onClick={share}><People />{t.frShare}</button>
            <a className="act" href={`https://wa.me/?text=${encodeURIComponent(t.frShareTxt + " " + linkFor(me.code))}`} target="_blank" rel="noopener">WhatsApp</a>
          </>
        ) : (
          <p className="meta" style={{ margin: 0 }}>{t.frNameFirst}</p>
        )}
        {list.length === 0 ? (
          <p className="meta" style={{ margin: 0 }}>{t.frNone}</p>
        ) : (
          <div className="frList">
            {list.map((f) => (
              <div key={f.id} className="frRow">
                <span className="av" aria-hidden="true">{(f.name || "?")[0].toUpperCase()}</span>
                <b>{f.name || "?"}</b>
                <button className="linkbtn" onClick={() => remove(f.id)}>{t.frRemove}</button>
              </div>
            ))}
          </div>
        )}
        <button className="linkbtn frNew" onClick={newLink}>{t.frNewLink}</button>
      </div>
    </>
  );
}

/** Seite /freunde/<code>: Einladung annehmen */
export function InviteAccept({ code }: { code: string }) {
  const { t, lang, userId, refreshFriends } = useApp();
  const sb = supabaseBrowser();
  const [info, setInfo] = useState<{ name: string; is_me: boolean; already: boolean } | null | "bad">(null);
  const [myName, setMyName] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!sb) return;
    let alive = true;
    (async () => {
      const r = await sb.rpc("friend_invite", { p_code: code });
      const row = (r.data as { name: string; is_me: boolean; already: boolean }[] | null)?.[0];
      if (!alive) return;
      setInfo(r.error || !row ? "bad" : row);
      if (userId) {
        const p = await sb.from("profiles").select("name").eq("id", userId).maybeSingle();
        if (alive) setMyName(p.data?.name ?? "");
      }
    })();
    return () => {
      alive = false;
    };
  }, [sb, code, userId]);

  // Nach dem Login hierher zurückkommen
  const rememberHere = () => {
    document.cookie = `next=${encodeURIComponent(`/freunde/${code}`)}; path=/; max-age=3600; samesite=lax`;
  };

  const accept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sb || busy) return;
    setBusy(true);
    if (!myName) {
      const n = name.trim().slice(0, 40);
      if (!n) return setBusy(false);
      await sb.from("profiles").update({ name: n }).eq("id", userId);
      setMyName(n);
    }
    const { error } = await sb.rpc("add_friend", { p_code: code });
    setBusy(false);
    if (error) return setInfo("bad");
    setDone(true);
    refreshFriends();
  };

  if (!sb || info === null) return <div className="page dbody"><p className="meta">…</p></div>;

  return (
    <div className="page dbody frInv">
      <h2>{t.frInvT}</h2>
      {info === "bad" ? (
        <p>{t.frBad}</p>
      ) : (
        <>
          <div className="frWho">
            <span className="av big" aria-hidden="true">{(info.name || "?")[0].toUpperCase()}</span>
            <div><b>{info.name || "?"}</b> {t.frInvBy}</div>
          </div>
          <p className="meta">{t.frInvS}</p>
          {info.is_me ? (
            <p>{t.frMe}</p>
          ) : done || info.already ? (
            <>
              <div className="note ok">{done ? t.frAdded : t.frAlready}</div>
              <Link href="/entdecken" className="act pri">{lang === "de" ? "Events ansehen" : "See events"}</Link>
            </>
          ) : !userId ? (
            <Link href="/login" className="act pri" onClick={rememberHere}>{t.login}</Link>
          ) : myName === null ? null : (
            <form className="form" onSubmit={accept}>
              {!myName && (
                <label>{t.frName}<input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required autoComplete="nickname" /></label>
              )}
              <button className="act pri" disabled={busy}>{t.frAccept}</button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
