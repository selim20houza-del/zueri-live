"use client";
/* eslint-disable @next/next/no-img-element -- Vorschau des eigenen Flyers */
import { useRef, useState } from "react";
import { uploadFlyer } from "@/lib/flyer-upload";
import { useApp } from "./Providers";

const TXT = {
  de: { pick: "📷 Flyer hochladen", change: "📷 Anderes Bild", busy: "Wird hochgeladen…", link: "oder Link einfügen", remove: "Entfernen",
    err: { size: "Das Bild ist zu gross (max. 3 MB).", type: "Bitte ein Bild wählen (JPG, PNG oder WebP).", nokey: "Hochladen ist noch nicht eingerichtet.", many: "Heute sind schon zu viele Flyer hochgeladen worden. Bitte füge einen Link zum Flyer ein oder versuch es morgen nochmals.", fail: "Hochladen hat nicht geklappt. Bitte nochmals versuchen." } },
  en: { pick: "📷 Upload flyer", change: "📷 Other image", busy: "Uploading…", link: "or paste a link", remove: "Remove",
    err: { size: "The image is too large (max. 3 MB).", type: "Please choose an image (JPG, PNG or WebP).", nokey: "Uploading isn’t set up yet.", many: "Too many flyers were uploaded today. Please paste a link to the flyer or try again tomorrow.", fail: "Upload failed. Please try again." } },
};

/** Bild auf dem Gerät verkleinern (max. 1600 px, JPEG), damit das Hochladen schnell geht */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob ?? file;
  } catch {
    return file; // Format, das der Browser nicht lesen kann: Original schicken, der Server prüft
  }
}

/**
 * Flyer-Feld für Formulare: Bild hochladen (Handy-Galerie oder Kamera) oder Link einfügen.
 * Das Ergebnis landet im normalen Feld `name` (Standard: flyer_url).
 */
export default function FlyerField({ label, hint, defaultValue = "", name = "flyer_url" }: { label: string; hint?: string; defaultValue?: string; name?: string }) {
  const { lang } = useApp();
  const t = TXT[lang];
  const [url, setUrl] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr(null);
    setBusy(true);
    const blob = await shrink(f);
    const fd = new FormData();
    fd.append("file", blob, "flyer.jpg");
    const r = await uploadFlyer(fd).catch(() => ({ error: "fail" as const, url: undefined }));
    setBusy(false);
    if (r.url) setUrl(r.url);
    else setErr(t.err[r.error ?? "fail"]);
  };

  return (
    <div className="flyerField">
      <span className="ffLabel">{label}{hint && <small> {hint}</small>}</span>
      <div className="ffRow">
        {url && <img src={url} alt="" referrerPolicy="no-referrer" className="ffPrev" />}
        <div className="ffBtns">
          <button type="button" className="act" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? t.busy : url ? t.change : t.pick}</button>
          {url && !busy && <button type="button" className="linkbtn" onClick={() => setUrl("")}>{t.remove}</button>}
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
      {err && <div className="note err" role="alert">{err}</div>}
      <input name={name} type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`https://… (${t.link})`} aria-label={`${label}: ${t.link}`} />
    </div>
  );
}
