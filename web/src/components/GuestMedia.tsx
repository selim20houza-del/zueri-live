"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setInstagram } from "@/lib/instagram";
import { finishUpload, removeMedia, startUpload } from "@/lib/media";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useApp } from "./Providers";

/* Fotos und Videos von Gästen und Instagram im Profil (Ideen von Mapin). Daten: Migration 0017_gaeste.sql. */

type Media = { id: string; kind: "photo" | "video"; url: string; credit_name: string | null; credit_instagram: string | null };

const AFTER_MS = 3 * 86400000;

/** Auf der Event-Seite: freigegebene Fotos/Videos und (ab Beginn bis 3 Tage danach) hochladen */
export function GuestMedia({ eventId, startsAt, endsAt }: { eventId: string; startsAt: string; endsAt: string }) {
  const { lang, userId, isAdmin, toast } = useApp();
  const de = lang === "de";
  const sb = supabaseBrowser();
  const [list, setList] = useState<Media[] | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [big, setBig] = useState<Media | null>(null);
  const [ok, setOk] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!sb) return;
    let alive = true;
    sb.from("event_media").select("id, kind, url, credit_name, credit_instagram").eq("event_id", eventId).order("created_at").limit(60)
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (!alive) return;
        setList(error ? null : (data as Media[]));
        const now = Date.now();
        setOpen(new Date(startsAt).getTime() <= now && now < new Date(endsAt).getTime() + AFTER_MS);
      });
    return () => {
      alive = false;
    };
  }, [sb, eventId, startsAt, endsAt]);

  if (!sb || list === null || (!open && list.length === 0)) return null;

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    for (const f of Array.from(files).slice(0, 5)) {
      setBusy(f.name);
      const r = await startUpload(eventId, f.type, f.size, ok);
      if (r.error || !r.path || !r.token || !r.id) {
        setBusy(null);
        const msg: Record<string, [string, string]> = {
          login: ["Bitte zuerst anmelden", "Please log in first"],
          consent: ["Bitte zuerst den Haken setzen", "Please tick the box first"],
          type: ["Nur Fotos (JPG, PNG, WebP) oder Videos (MP4, MOV)", "Only photos (JPG, PNG, WebP) or videos (MP4, MOV)"],
          size: ["Zu gross: Fotos bis 10 MB, Videos bis 50 MB", "Too big: photos up to 10 MB, videos up to 50 MB"],
          time: ["Hochladen geht ab Beginn bis 3 Tage nach dem Event", "Uploads open from the start until 3 days after"],
          many: ["Heute schon 10 Dateien hochgeladen", "You’ve uploaded 10 files today"],
          fail: ["Hochladen hat nicht geklappt", "Upload failed"],
        };
        return toast(msg[r.error ?? "fail"][de ? 0 : 1]);
      }
      const up = await sb.storage.from("gaeste").uploadToSignedUrl(r.path, r.token, f, { contentType: f.type });
      if (up.error) {
        setBusy(null);
        return toast(de ? "Hochladen hat nicht geklappt" : "Upload failed");
      }
      if (!(await finishUpload(r.id)).ok) {
        setBusy(null);
        return toast(de ? "Hochladen hat nicht geklappt" : "Upload failed");
      }
    }
    setBusy(null);
    if (file.current) file.current.value = "";
    toast(de ? "Danke! Wir prüfen es kurz, dann erscheint es hier." : "Thanks! We’ll check it quickly, then it shows up here.");
  };

  const remove = async (m: Media) => {
    const r = await removeMedia(m.id);
    if (r.ok) {
      setList((l) => (l ? l.filter((x) => x.id !== m.id) : l));
      setBig(null);
    }
  };

  const credit = (m: Media) => (
    <>
      {m.credit_name ?? ""}
      {m.credit_instagram && <> <a className="igLink" href={`https://instagram.com/${m.credit_instagram}`} target="_blank" rel="noopener">@{m.credit_instagram}</a></>}
    </>
  );

  return (
    <section aria-label={de ? "Fotos und Videos von Gästen" : "Photos and videos from guests"}>
      <div className="sec">{de ? "Fotos & Videos von Gästen" : "Photos & videos from guests"}{list.length ? ` · ${list.length}` : ""}</div>
      {list.length > 0 && (
        <div className="gm">
          {list.map((m) => (
            <button key={m.id} className="gmItem" onClick={() => setBig(m)} aria-label={de ? "Gross ansehen" : "View large"}>
              {m.kind === "photo" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.url} alt="" loading="lazy" />
              ) : (
                <><video src={m.url + "#t=0.1"} muted playsInline preload="metadata" /><span className="gmPlay" aria-hidden="true">▶</span></>
              )}
            </button>
          ))}
        </div>
      )}
      {open && (
        userId ? (
          <>
          <label className="gmOk">
            <input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} />
            <span>{de ? "Ich darf die Aufnahme verwenden und erkennbare Personen sind einverstanden (" : "I’m allowed to use this and recognisable people agree ("}
              <Link href="/nutzungsbedingungen" target="_blank">{de ? "Nutzungsbedingungen" : "terms of use"}</Link>).</span>
          </label>
          <label className="act gmUp" aria-busy={Boolean(busy)} aria-disabled={!ok}>
            {busy ? (de ? "Lädt hoch…" : "Uploading…") : (de ? "📸 Foto oder Video teilen" : "📸 Share a photo or video")}
            <input ref={file} type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" multiple hidden disabled={Boolean(busy) || !ok}
              onChange={(e) => upload(e.target.files)} />
          </label>
          </>
        ) : (
          <Link href="/login" className="act gmUp">{de ? "Anmelden, um Fotos zu teilen" : "Log in to share photos"}</Link>
        )
      )}
      {open && <p className="meta gmNote">{de ? "Wird vor dem Veröffentlichen kurz geprüft. Bitte nur eigene Aufnahmen." : "Checked before it goes live. Only share your own shots."}</p>}

      {big && (
        <dialog className="gmBig" aria-label={de ? "Foto oder Video" : "Photo or video"} onClose={() => setBig(null)}
          ref={(d) => { if (d && !d.open) d.showModal(); }}
          onClick={(e) => { if (e.target === e.currentTarget) setBig(null); }}>
          <div>
            {big.kind === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={big.url} alt="" />
            ) : (
              <video src={big.url} controls autoPlay playsInline />
            )}
            <div className="gmBar">
              <span>{credit(big)}</span>
              {isAdmin && <button className="linkbtn" onClick={() => remove(big)}>{de ? "Entfernen" : "Remove"}</button>}
              <Link className="linkbtn" href={`/melden?typ=medien&id=${big.id}&seite=${encodeURIComponent(`/events/${eventId}`)}`}>{de ? "Melden" : "Report"}</Link>
              <button className="linkbtn" onClick={() => setBig(null)}>{de ? "Schliessen" : "Close"}</button>
            </div>
          </div>
        </dialog>
      )}
    </section>
  );
}

/** Instagram-Name im Profil (auf der Freunde-Seite) */
export function InstagramField({ value }: { value: string | null }) {
  const { lang, toast } = useApp();
  const de = lang === "de";
  const [saved, setSaved] = useState(value ?? "");
  const [v, setV] = useState(value ?? "");
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const r = await setInstagram(v);
    setBusy(false);
    if (!r.ok) return toast(de ? "Das ist kein gültiger Instagram-Name" : "That’s not a valid Instagram name");
    setSaved(r.value ?? "");
    setV(r.value ?? "");
    toast(de ? "Gespeichert" : "Saved");
  };
  return (
    <form className="form soName" onSubmit={save}>
      <label>
        Instagram <small>({de ? "freiwillig" : "optional"})</small>
        <span className="igIn"><b aria-hidden="true">@</b><input value={v} onChange={(e) => setV(e.target.value)} maxLength={60} autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="lena.zh" /></span>
        <small>{de ? "Sichtbar für Freunde, bei deinen Kommentaren und Fotos." : "Shown to friends, on your comments and photos."}</small>
      </label>
      {v.trim().replace(/^@/, "") !== saved && <button className="act pri" disabled={busy}>{de ? "Speichern" : "Save"}</button>}
    </form>
  );
}
