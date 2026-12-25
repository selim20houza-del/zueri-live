"use client";
import { useNow } from "@/lib/live";
import type { EventItem } from "@/lib/types";
import EventRow from "./EventRow";

/** Rangliste für den Wochen-Tipp */
export default function TippList({ events }: { events: EventItem[] }) {
  const now = useNow();
  return <div className="evs">{events.map((e, i) => <EventRow key={e.id} event={e} now={now} rank={i + 1} showDay />)}</div>;
}
