"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { tl } from "@/lib/i18n";
import { supabaseBrowser } from "@/lib/supabase/client";
import { dateShort } from "@/lib/time";
import type { Lang } from "@/lib/types";
import { Chev } from "./Icons";
import { useApp } from "./Providers";

/* Kommentare und Bewertungen (Idee vom Konkurrenten Mapin). Daten: Migration 0017_gaeste.sql.
   Fehlen die Tabellen noch (Migration nicht eingespielt), bleiben die Blöcke einfach leer. */

type Comment = { id: string; user_id: string; name: string; body: string; created_at: string; instagram: string | null };

const ago = (iso: string, lang: Lang) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  const de = lang === "de";
  if (m < 1) return de ? "gerade eben" : "just now";
  if (m < 60) return de ? `vor ${m} Min.` : `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return de ? `vor ${h} Std.` : `${h} h ago`;
  return dateShort(iso, lang);
};

export function Comments({ eventId }: { eventId: string }) {
  const { t, lang, userId, isAdmin, toast } = useApp();
  const sb = supabaseBrowser();
  const [list, setList] = useState<Comment[] | null>(null);
  const [name, setName] = useState(() => {
    try {
      return typeof window === "undefined" ? "" : (localStorage.getItem("ze-name") ?? "");
    } catch {
      return "";
    }
  });
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    if (!sb) return;
    let alive = true;
    sb.from("event_comments").select("id, user_id, name, body, created_at, instagram").eq("event_id", eventId).order("created_at").limit(200)
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (alive) setList(error ? null : (data as Comment[]));
      });
    return () => {
      alive = false;
    };
  }, [sb, eventId, rev]);

  if (!sb || list === null) return null;

  const send = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const n = name.trim().slice(0, 40);
    const b = body.trim().slice(0, 500);
    if (!n || !b || busy) return;
    setBusy(true);
    const { error } = await sb.from("event_comments").insert({ event_id: eventId, name: n, body: b });
    setBusy(false);
    if (error) return toast(/too many/.test(error.message) ? t.cmMany : t.cmErr);
    try {
      localStorage.setItem("ze-name", n);
    } catch {}
    setBody("");
    setRev((r) => r + 1);
  };
  const del = async (id: string) => {
    const { error } = await sb.from("event_comments").delete().eq("id", id);
    if (!error) setList((l) => (l ? l.filter((c) => c.id !== id) : l));
  };

  return (
    <section aria-label={t.cmT}>
      <div className="sec">{t.cmT}{list.length ? ` · ${list.length}` : ""}</div>
      <div className="cms">
        {list.length === 0 && <p className="meta">{t.cmEmpty}</p>}
        {list.map((c) => (
          <div key={c.id} className="cm">
            <span className="av" aria-hidden="true">{c.name[0]?.toUpperCase()}</span>
            <div>
              <b>{c.name}</b>
              {c.instagram && <> <a className="igLink" href={`https://instagram.com/${c.instagram}`} target="_blank" rel="noopener">@{c.instagram}</a></>}
              {" "}<small>{ago(c.created_at, lang)}</small>
              <p>{c.body}</p>
              <span className="cmActs">
                {(c.user_id === userId || isAdmin) && (
                  <button className="linkbtn" onClick={() => del(c.id)}>{t.cmDel}</button>
                )}
                {c.user_id !== userId && (
                  <Link className="linkbtn report" href={`/melden?typ=kommentar&id=${c.id}&seite=${encodeURIComponent(`/events/${eventId}`)}`}>
                    {lang === "de" ? "Melden" : "Report"}
                  </Link>
                )}
              </span>
            </div>
          </div>
        ))}
      </div>
      {userId ? (
        <form className="cmForm" onSubmit={send}>
          {!localName(name) && (
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t.cmName} aria-label={t.cmName} maxLength={40} required autoComplete="nickname" />
          )}
          <div className="cmRow">
            <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder={t.cmPh} aria-label={t.cmPh} maxLength={500} rows={2} required />
            <button className="act pri" disabled={busy || !body.trim() || !name.trim()}>{t.cmSend}</button>
          </div>
          {localName(name) && (
            <small className="meta">
              {name} · <button type="button" className="linkbtn" onClick={() => { try { localStorage.removeItem("ze-name"); } catch {} setName(""); }}>{lang === "de" ? "Name ändern" : "Change name"}</button>
            </small>
          )}
        </form>
      ) : (
        <Link href="/login" className="act cmLogin">{t.cmLogin}</Link>
      )}
    </section>
  );
}

/** Name schon gespeichert? Dann nicht jedes Mal das Namensfeld zeigen */
function localName(current: string) {
  try {
    const n = localStorage.getItem("ze-name");
    return Boolean(n && n === current);
  } catch {
    return false;
  }
}

/** Sterne zum Antippen (oder nur Anzeige) */
export function Stars({ value, onPick, size = 26, label }: { value: number; onPick?: (n: number) => void; size?: number; label: string }) {
  return (
    <span className="stars" role={onPick ? "radiogroup" : "img"} aria-label={onPick ? label : `${label}: ${value} / 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onPick ? (
          <button key={n} type="button" role="radio" aria-checked={Math.round(value) === n} aria-label={`${n}`} onClick={() => onPick(n)}
            data-on={n <= Math.round(value) ? "1" : "0"} style={{ fontSize: size }}>★</button>
        ) : (
          <span key={n} data-on={n <= Math.round(value) ? "1" : "0"} style={{ fontSize: size }} aria-hidden="true">★</span>
        ),
      )}
    </span>
  );
}

const fmt = (avg: number, lang: Lang) => avg.toLocaleString(lang === "de" ? "de-CH" : "en-GB", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Bewertung auf der Event-Seite: Durchschnitt und eigene Sterne, sobald das Event begonnen hat */
export function Rating({ eventId, startsAt }: { eventId: string; startsAt: string }) {
  const { t, lang, userId, toast } = useApp();
  const sb = supabaseBrowser();
  const [sum, setSum] = useState<{ avg: number; n: number } | null>(null);
  const [mine, setMine] = useState(0);
  const [started, setStarted] = useState(false);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    if (!sb || new Date(startsAt).getTime() > Date.now()) return;
    let alive = true;
    (async () => {
      const r = await sb.rpc("event_rating", { p_event: eventId });
      const row = (r.data as { avg: number | null; n: number }[] | null)?.[0];
      const m = userId ? await sb.from("event_ratings").select("stars").eq("event_id", eventId).maybeSingle() : null;
      if (!alive) return;
      setStarted(true);
      setSum(r.error ? null : { avg: Number(row?.avg ?? 0), n: row?.n ?? 0 });
      setMine(m?.data?.stars ?? 0);
    })();
    return () => {
      alive = false;
    };
  }, [sb, eventId, userId, startsAt, rev]);

  if (!sb || !started || sum === null) return null;

  const pick = async (n: number) => {
    setMine(n);
    const { error } = await sb.from("event_ratings").upsert({ event_id: eventId, user_id: userId, stars: n });
    if (error) return toast(t.cmErr);
    toast(t.rateThanks);
    setRev((r) => r + 1);
  };

  return (
    <section className="rate" aria-label={t.rateT}>
      <div className="sec">{t.rateT}</div>
      <div className="rateBox">
        <div className="rateAvg">
          {sum.n ? (
            <><b>{fmt(sum.avg, lang)}</b><Stars value={sum.avg} size={16} label={t.rateT} /><small>{sum.n} {sum.n === 1 ? t.rate1 : t.rateN}</small></>
          ) : (
            <small>{t.rateNone}</small>
          )}
        </div>
        {userId ? (
          <div className="rateMine">
            <small>{t.rateYours}</small>
            <Stars value={mine} onPick={pick} label={t.rateYours} />
          </div>
        ) : (
          <Link href="/login" className="linkbtn">{t.rateLogin}</Link>
        )}
      </div>
    </section>
  );
}

/** Durchschnitt über alle Events eines Veranstalters (z. B. auf dessen Profil) */
export function OrganizerRating({ slug }: { slug: string }) {
  const { t, lang } = useApp();
  const sb = supabaseBrowser();
  const [sum, setSum] = useState<{ avg: number; n: number } | null>(null);
  useEffect(() => {
    if (!sb) return;
    sb.rpc("organizer_rating", { p_slug: slug }).then((r: { data: unknown; error: unknown }) => {
      const row = (r.data as { avg: number | null; n: number }[] | null)?.[0];
      if (!r.error && row?.n) setSum({ avg: Number(row.avg), n: row.n });
    });
  }, [sb, slug]);
  if (!sum) return null;
  return (
    <p className="orgRate">
      <Stars value={sum.avg} size={16} label={t.rateOrg} />
      <b>{fmt(sum.avg, lang)}</b> <small>{t.rateOrg} · {sum.n} {sum.n === 1 ? t.rate1 : t.rateN}</small>
    </p>
  );
}

type Past = { id: string; title_de: string; title_en: string; starts_at: string };

/** Im Profil: Events der letzten 14 Tage, zu denen man hinging, zum Bewerten */
export function PastToRate() {
  const { t, lang, userId, going } = useApp();
  const sb = supabaseBrowser();
  const [list, setList] = useState<(Past & { mine: number })[]>([]);
  useEffect(() => {
    if (!sb || !userId || going.size === 0) return;
    const now = new Date();
    (async () => {
      const { data, error } = await sb
        .from("events")
        .select("id, title_de, title_en, starts_at")
        .in("id", [...going])
        .lte("starts_at", now.toISOString())
        .gte("starts_at", new Date(now.getTime() - 14 * 86400000).toISOString())
        .order("starts_at", { ascending: false });
      if (error || !data?.length) return;
      const r = await sb.from("event_ratings").select("event_id, stars").in("event_id", data.map((e: Past) => e.id));
      if (r.error) return;
      const m = new Map((r.data ?? []).map((x: { event_id: string; stars: number }) => [x.event_id, x.stars]));
      setList((data as Past[]).map((e) => ({ ...e, mine: Number(m.get(e.id) ?? 0) })));
    })();
  }, [sb, userId, going]);
  if (!list.length) return null;
  return (
    <>
      <h3 className="pfH">{t.pastT}</h3>
      <p className="meta" style={{ margin: "-4px 0 8px" }}>{t.pastS}</p>
      <div className="pfList">
        {list.map((e) => (
          <Link key={e.id} href={`/events/${e.id}`}>
            <span>
              <b>{tl({ de: e.title_de, en: e.title_en }, lang)}</b>
              <small>{dateShort(e.starts_at, lang)} · {e.mine ? `${"★".repeat(e.mine)}` : t.rateT}</small>
            </span>
            <Chev />
          </Link>
        ))}
      </div>
    </>
  );
}
