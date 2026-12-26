"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { hasSupabase } from "@/lib/supabase/env";
import { X } from "./Icons";
import { useApp } from "./Providers";

const KEY = "ze-account-pop";
/** So lange bleibt das Popup nach dem Wegklicken weg */
const PAUSE_DAYS = 7;
/** So viele ruhige Sekunden (nichts offen, niemand tippt), bis es erscheint */
const WAIT_SECONDS = 5;
/** Beim allerersten Besuch (noch keine Interessen gewählt oder abgelehnt) erst in Ruhe umschauen lassen */
const WAIT_FIRST_VISIT = 20;

// Nur dort, wo man Events anschaut: nicht bei Login, Formularen, Rechtstexten oder im Admin-Bereich
const showOn = (path: string) => ["/", "/entdecken", "/kalender", "/wochen-tipp"].includes(path) || /^\/(events|artists|organizers)\//.test(path);

const paused = () => {
  try {
    return Date.now() - Number(localStorage.getItem(KEY) ?? 0) < PAUSE_DAYS * 86400000;
  } catch {
    return false;
  }
};

const busy = () =>
  document.hidden ||
  document.querySelector('dialog[open], .menu') !== null ||
  document.activeElement?.matches("input, textarea, select") === true;

/** Lädt Besucher ohne Login ein, ein Konto zu erstellen. Lässt sich immer wegklicken. */
export default function AccountPopup() {
  const { t, lang, userId, ready, prefs } = useApp();
  const path = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const [closed, setClosed] = useState(false);
  const de = lang === "de";
  const active = hasSupabase && ready && !userId && !closed && showOn(path);

  const wait = prefs ? WAIT_SECONDS : WAIT_FIRST_VISIT;

  useEffect(() => {
    const dlg = ref.current;
    if (!active || !dlg || paused()) return;
    let calm = 0;
    const timer = window.setInterval(() => {
      calm = busy() ? 0 : calm + 1;
      if (calm < wait) return;
      window.clearInterval(timer);
      dlg.showModal();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, path, wait]);

  if (!active) return null;

  // Läuft bei jedem Schliessen: X, «Später», Esc, Tippen daneben und Klick auf einen Link
  const onClose = () => {
    try {
      localStorage.setItem(KEY, String(Date.now()));
    } catch {}
    setClosed(true);
  };
  const close = () => ref.current?.close();

  return (
    <dialog ref={ref} className="box accPop" aria-labelledby="acc-t" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="accIn">
        <button className="iconbtn accX" aria-label={t.close} onClick={close}><X /></button>
        <h3 id="acc-t">{de ? "Hol dir dein Konto" : "Get your account"}</h3>
        <p>{de ? "Gratis und in einer Minute erstellt." : "Free and set up in a minute."}</p>
        <ul>
          <li><span aria-hidden="true">❤️</span>{de ? "Gemerkte Events auf allen Geräten" : "Your saved events on every device"}</li>
          <li><span aria-hidden="true">👯</span>{de ? "Sehen, wohin deine Freunde gehen" : "See where your friends are going"}</li>
          <li><span aria-hidden="true">🪩</span>{de ? "Mit deiner Crew den Abend planen" : "Plan the night with your crew"}</li>
        </ul>
        <Link href="/login?neu=1" className="act pri" onClick={close}>{de ? "Konto erstellen" : "Create account"}</Link>
        <button className="act" onClick={close}>{de ? "Später" : "Later"}</button>
        <p className="accLogin">{de ? "Schon ein Konto?" : "Already have an account?"} <Link href="/login" onClick={close}>{de ? "Anmelden" : "Log in"}</Link></p>
      </div>
    </dialog>
  );
}
