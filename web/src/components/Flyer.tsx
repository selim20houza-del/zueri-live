"use client";
/* eslint-disable @next/next/no-img-element -- Flyer kommen von fremden Seiten (Veranstalter, Clubs) und werden direkt von dort geladen */
import { useEffect, useRef, useState } from "react";
import { CAT_EMOJI } from "@/lib/i18n";
import type { Category } from "@/lib/types";
import BackButton from "./BackButton";
import { useApp } from "./Providers";

/** Hostname für die Quellenangabe, z. B. «exil.club» */
const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

/**
 * Merkt, wenn ein Bild nicht lädt. Prüft auch nach dem Laden der Seite,
 * denn ein Fehler vor dem Start von React löst onError nicht mehr aus.
 */
function useImgOk() {
  const ref = useRef<HTMLImageElement>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const i = ref.current;
    if (i && i.complete && i.naturalWidth === 0) setOk(false);
  }, []);
  return { ref, ok, fail: () => setOk(false) };
}

/** Flyer als Bild einer Karte. Ohne Flyer oder wenn er nicht lädt: Fläche in der Kategorie-Farbe mit Symbol. */
export function Poster({ src, cat, eager }: { src?: string | null; cat: Category; eager?: boolean }) {
  const { ref, ok, fail } = useImgOk();
  if (!src || !ok) return <span className="noPic" aria-hidden="true">{CAT_EMOJI[cat]}</span>;
  return (
    <img ref={ref} className="pic" src={src} alt="" loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" onError={fail} />
  );
}

/**
 * Kopf der Event-Seite. Mit Flyer: Flyer gross auf unscharfem Hintergrund, Tippen öffnet ihn ganz.
 * Ohne Flyer (oder wenn er nicht lädt): eine ruhige Fläche in der Kategorie-Farbe mit Symbol.
 */
export function FlyerHead({ src, source, title, cat, share, children }: { cat: Category; share: React.ReactNode; src?: string | null; source?: string | null; title: string; children: React.ReactNode }) {
  const { t } = useApp();
  const { ref, ok, fail } = useImgOk();
  const show = !!src && ok;
  const src2 = source ? host(source) : null;
  return (
    <div className={"dhead" + (show ? " fl" : "")}>
      {show ? (
        <>
          <img className="fbg" src={src} alt="" aria-hidden="true" referrerPolicy="no-referrer" />
          <a className="fimg" href={src} target="_blank" rel="noopener" title={t.flyerOpen}>
            <img ref={ref} src={src} alt={`${t.flyer}: ${title}`} referrerPolicy="no-referrer" onError={fail} />
          </a>
        </>
      ) : (
        <span className="noPic" aria-hidden="true">{CAT_EMOJI[cat]}</span>
      )}
      <BackButton label={t.back} />
      {share}
      <div className="frow">
        {children}
        {show && src2 && (
          <a className="fsrc" href={source!} target="_blank" rel="noopener">{t.flyerSrc}{src2}</a>
        )}
      </div>
    </div>
  );
}
