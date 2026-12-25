"use client";
import { useEffect, useState } from "react";
import type { EventCard } from "./types";

/** Läuft das Event gerade? (Beginn erreicht, Ende noch nicht, nicht abgesagt) */
export const isLive = (e: EventCard, now: number | null) =>
  now !== null && !e.cancelled && Date.parse(e.startsAt) <= now && now < Date.parse(e.endsAt);

/** Aktuelle Zeit, erst nach dem Laden im Browser (sonst passt das Server-HTML nicht), jede Minute neu */
export function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => { clearTimeout(first); clearInterval(id); };
  }, []);
  return now;
}
