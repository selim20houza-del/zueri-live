"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/supabase/env";
import { Logo, Menu } from "./Icons";
import { useApp } from "./Providers";

export default function Header() {
  const { lang, t, userId, isAdmin, push, setPush } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Menü schliesst auch mit Esc (Fokus zurück auf den Knopf) und beim Tippen daneben
  const box = useRef<HTMLElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      btn.current?.focus();
    };
    const tap = (e: PointerEvent) => {
      const n = e.target as Node;
      if (!box.current?.contains(n) && !btn.current?.contains(n)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", tap);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", tap);
    };
  }, [open]);

  const setLang = (l: string) => {
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  const logout = async () => {
    await supabaseBrowser()?.auth.signOut();
    setOpen(false);
    router.refresh();
  };

  return (
    <header className="top" style={{ position: "relative" }}>
      <Link href="/" className="brand">
        <span className="logo"><Logo /></span>
        <h1>Place to be<span>{t.tagline}</span></h1>
      </Link>
      <button ref={btn} className="iconbtn" aria-label={lang === "de" ? "Menü" : "Menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
        <Menu />
      </button>
      {open && (
        <nav ref={box} className="menu" aria-label={lang === "de" ? "Menü" : "Menu"} onClick={() => setOpen(false)}>
          {/* Auf breiten Bildschirmen gibt es die Leiste unten nicht */}
          <Link className="wideOnly" href="/entdecken">{t.discover}</Link>
          <Link className="wideOnly" href="/entdecken?tag=fav">{t.fav}</Link>
          <Link href="/kalender">{t.calendar}</Link>
          <Link href="/profil">{lang === "de" ? "Profil" : "Profile"}</Link>
          <Link href="/submit">{t.submit}</Link>
          {hasSupabase && !userId && <Link href="/login">{t.login}</Link>}
          {isAdmin && <Link href="/admin">{t.admin}</Link>}
          {isAdmin && <Link href="/admin/buero">Büro</Link>}
          {isAdmin && <Link href="/admin/marketing">Marketing-Plan</Link>}
          {(push === "on" || push === "off") && (
            <button onClick={() => setPush(push !== "on")} aria-pressed={push === "on"}>
              {push === "on" ? "🔔 " + t.pushOn : "🔕 " + t.pushOff}
            </button>
          )}
          {userId && <button onClick={logout}>{t.logout}</button>}
          <button onClick={() => setLang(lang === "de" ? "en" : "de")} lang={lang === "de" ? "en" : "de"}>{lang === "de" ? "English" : "Deutsch"}</button>
        </nav>
      )}
    </header>
  );
}
