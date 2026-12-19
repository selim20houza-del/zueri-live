"use client";
import { isLive, useNow } from "@/lib/live";
import type { EventItem } from "@/lib/types";
import { useApp } from "./Providers";

/** «Läuft gerade»-Hinweis auf der Event-Seite (nur im Browser berechnet) */
export default function LiveBadge({ event }: { event: EventItem }) {
  const { t } = useApp();
  const now = useNow();
  if (!isLive(event, now)) return null;
  return <b className="liveTag big"><span className="liveDot" aria-hidden="true" />{t.liveNow}</b>;
}
