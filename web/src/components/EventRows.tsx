"use client";
import { useNow } from "@/lib/live";
import type { EventCard } from "@/lib/types";
import EventRow from "./EventRow";

/** Liste von Event-Karten mit Datum, für Profile. Mit ranked als Rangliste (Wochen-Tipp). */
export default function EventRows({ events, ranked }: { events: EventCard[]; ranked?: boolean }) {
  const now = useNow();
  return <div className="evs">{events.map((e, i) => <EventRow key={e.id} event={e} now={now} rank={ranked ? i + 1 : undefined} showDay={ranked} showDate={!ranked} />)}</div>;
}
