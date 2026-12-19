"use client";
/* eslint-disable @next/next/no-img-element -- Fotos aus dem eigenen Bildspeicher */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { deleteGuestPhoto, uploadGuestPhoto } from "@/lib/photo-upload";
import { supabaseBrowser } from "@/lib/supabase/client";
import { shrink } from "./FlyerField";
import { useApp } from "./Providers";

/* Fotos von Gästen nach dem Event (Idee vom Konkurrenten Mapin). Daten: Migration 0017.
   Alle sehen freigegebene Fotos; eigene wartende Fotos sieht man mit dem Hinweis «Wartet auf Freigabe».
   Fehlt die Tabelle noch (Migration nicht eingespielt), bleibt der Block leer. */

type Photo = { id: string; path: string; name: string | null; status: string; user_id: string };

const AFTER = 7 * 86400000;

export function GuestPhotos({ eventId, startsAt, endsAt }: { eventId: string; startsAt: string; endsAt: string }) {
  const { t, userId, isAdmin, toast } = useApp();
  const sb = supabaseBrowser();
  const [list, setList] = useState<Photo[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [rev, setRev] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [now] = useState(() => Date.now());
  const started = new Date(startsAt).getTime() <= now;
  const canUpload = started && new Date(endsAt).getTime() + AFTER >= now;

  useEffect(() => {
    if (!sb || !started) return;
    let alive = true;
    sb.from("event_photos").select("id, path, name, status, user_id").eq("event_id", eventId).neq("status", "rejected").order("created_at").limit(120)
      .then(({ data, error }: { data: unknown; error: unknown }) => {
        if (alive) setList(error ? null : (data as Photo[]));
      });
    return () => {
      alive = false;
    };
  }, [sb, eventId, started, rev]);

  if (!sb || !started || list === null) return null;
  const url = (p: Photo) => sb.storage.from("guest-photos").getPublicUrl(p.path).data.publicUrl;
  const visible = list.filter((p) => p.status === "approved" || p.user_id === userId);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = [...(e.target.files ?? [])].slice(0, 10);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    let ok = 0;
    let err: string | null = null;
    for (const f of files) {
      const fd = new FormData();
      fd.append("event_id", eventId);
      fd.append("file", await shrink(f), "foto.jpg");
      const r = await uploadGuestPhoto(fd).catch(() => ({ error: "fail" as const, ok: false }));
      if (r.ok) ok++;
      else {
        err = t.phErr[r.error ?? "fail"];
        if (r.error === "many" || r.error === "login" || r.error === "time") break;
      }
    }
    setBusy(false);
    if (ok) setRev((x) => x + 1);
    toast(err && !ok ? err : t.phSent);
  };

  const del = async (id: string) => {
    if (await deleteGuestPhoto(id)) setList((l) => (l ? l.filter((p) => p.id !== id) : l));
  };

  return (
    <section aria-label={t.phT}>
      <div className="sec">{t.phT}{visible.length ? ` · ${visible.length}` : ""}</div>
      {visible.length === 0 && <p className="meta">{canUpload ? t.phEmpty : t.phClosed}</p>}
      {visible.length > 0 && (
        <div className="gph">
          {visible.map((p) => (
            <div key={p.id} className="gphI" data-pending={p.status !== "approved" ? "1" : "0"}>
              <button type="button" onClick={() => setOpen(url(p))} aria-label={t.phT}>
                <img src={url(p)} alt="" loading="lazy" />
              </button>
              {p.status !== "approved" && <span className="gphTag">{t.phPending}</span>}
              {(p.user_id === userId || isAdmin) && (
                <button type="button" className="gphDel" onClick={() => del(p.id)} aria-label={t.phDel}>×</button>
              )}
            </div>
          ))}
        </div>
      )}
      {canUpload && (userId ? (
        <>
          <button type="button" className="act gphAdd" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? t.phBusy : t.phAdd}</button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={pick} />
          <small className="meta">{t.phOk}</small>
        </>
      ) : (
        <Link href="/login" className="act cmLogin">{t.phLogin}</Link>
      ))}
      {open && (
        <div className="gphBig" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <img src={open} alt="" />
          <button type="button" aria-label={t.close} onClick={() => setOpen(null)}>×</button>
        </div>
      )}
    </section>
  );
}
