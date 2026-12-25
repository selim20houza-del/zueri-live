"use client";
import Link from "next/link";
import { useState } from "react";
import { tl } from "@/lib/i18n";
import type { EventItem } from "@/lib/types";
import { useApp } from "./Providers";

const FIRST = 8;

/** Line-up als kurze Knöpfe zum Profil. Bei langen Line-ups zuerst nur die ersten acht. */
export default function Lineup({ lineup }: { lineup: EventItem["lineup"] }) {
  const { lang } = useApp();
  const [all, setAll] = useState(false);
  const de = lang === "de";
  // Zwei mehr lohnt keinen Extra-Knopf
  const cut = !all && lineup.length > FIRST + 2;
  return (
    <>
      {(cut ? lineup.slice(0, FIRST) : lineup).map((l) => {
        const role = tl(l.role, lang);
        return (
          <Link key={l.artist.slug} className="pp" href={`/artists/${l.artist.slug}`}>
            <span>{l.artist.name}{role && role !== "DJ" && <small>{role}</small>}</span>
          </Link>
        );
      })}
      {cut && <button className="pp more" onClick={() => setAll(true)}>{de ? `Alle ${lineup.length} zeigen` : `Show all ${lineup.length}`}</button>}
    </>
  );
}
