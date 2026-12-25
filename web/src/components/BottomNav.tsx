"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { markPop, visited } from "@/lib/in-app";
import { Heart, HomeI, MapI, Search, UserI } from "./Icons";
import { useApp } from "./Providers";

type Tab = "start" | "find" | "map" | "fav" | "me";

/** Wunsch an die Liste/Karte, wenn man schon auf /entdecken ist (ohne neu zu laden) */
export type NavWish = { view: "list" | "map"; day?: "fav" | null };
export const NAV_EVENT = "ptb:nav";

function Bar({ sp }: { sp: URLSearchParams | null }) {
  const { t, lang } = useApp();
  const path = usePathname();
  const de = lang === "de";
  const onFind = path === "/entdecken";
  const fav = onFind && sp?.get("tag") === "fav";
  const map = onFind && sp?.get("ansicht") === "karte";

  let cur: Tab | null = null;
  if (path === "/") cur = "start";
  else if (onFind) cur = map ? "map" : fav ? "fav" : "find";
  else if (path === "/profil" || path === "/login") cur = "me";

  // Auf /entdecken nur umschalten statt neu laden, damit Filter und Karte bleiben
  const wish = (w: NavWish) => (ev: React.MouseEvent) => {
    if (!onFind) return;
    ev.preventDefault();
    window.dispatchEvent(new CustomEvent<NavWish>(NAV_EVENT, { detail: w }));
    window.scrollTo({ top: 0 });
  };

  // Start und Entdecken werden ganz vorgeladen, damit der Wechsel sofort da ist
  const items: { k: Tab; href: string; icon: React.ReactNode; label: string; prefetch?: boolean; onClick?: (e: React.MouseEvent) => void }[] = [
    { k: "start", href: "/", prefetch: true, icon: <HomeI />, label: de ? "Start" : "Home" },
    { k: "find", href: "/entdecken", prefetch: true, icon: <Search />, label: de ? "Entdecken" : "Discover", onClick: wish({ view: "list", day: fav ? null : undefined }) },
    { k: "map", href: "/entdecken?ansicht=karte", icon: <MapI />, label: t.map, onClick: wish({ view: "map" }) },
    { k: "fav", href: "/entdecken?tag=fav", icon: <Heart />, label: t.fav, onClick: wish({ view: "list", day: "fav" }) },
    { k: "me", href: "/profil", icon: <UserI />, label: de ? "Profil" : "Profile" },
  ];

  return (
    <nav className="bnav" aria-label={de ? "Hauptnavigation" : "Main navigation"}>
      {items.map((i) => (
        <Link key={i.k} href={i.href} prefetch={i.prefetch} onClick={i.onClick} aria-current={cur === i.k ? "page" : undefined}>
          {i.icon}
          <span>{i.label}</span>
        </Link>
      ))}
    </nav>
  );
}

function WithParams() {
  const sp = useSearchParams();
  return <Bar sp={new URLSearchParams(sp.toString())} />;
}

/** Feste Leiste unten (nur auf dem Handy), wie bei Instagram */
export default function BottomNav() {
  const path = usePathname();
  useEffect(() => visited(path), [path]);
  useEffect(() => {
    window.addEventListener("popstate", markPop);
    return () => window.removeEventListener("popstate", markPop);
  }, []);
  // Auf der Event-Seite steht unten stattdessen die Leiste mit Merken, Zusagen und Tickets (EventBar)
  if (path.startsWith("/events/")) return <div className="bnavSpace" aria-hidden="true" />;
  return (
    <>
      <div className="bnavSpace" aria-hidden="true" />
      <Suspense fallback={<Bar sp={null} />}>
        <WithParams />
      </Suspense>
    </>
  );
}
