"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/supabase/env";
import { Logo, Menu } from "./Icons";
import { useApp } from "./Providers";

export default function Header() {
  const { lang, t, userId, isAdmin, push, setPush } = useApp();
  const router = useRouter();
  const [open, setOpen] = useState(false);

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
      <div className="lang" role="group" aria-label="Sprache / Language">
        <button aria-pressed={lang === "de"} onClick={() => setLang("de")}>DE</button>
        <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
      </div>
      <button className="iconbtn" aria-label="Menü" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Menu />
      </button>
      {open && (
        <nav className="menu" onClick={() => setOpen(false)}>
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
        </nav>
      )}
    </header>
  );
}
