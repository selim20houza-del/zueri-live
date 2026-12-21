import Header from "@/components/Header";
import CalendarView from "@/components/CalendarView";
import { getEventsAhead } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata = { title: "Kalender · Place to be" };

// Monats-Kalender: pro Tag sehen, wie viele Events es gibt, und Wochen im Voraus planen.
// /kalender?tag=2026-12-31 öffnet direkt diesen Tag.
export default async function CalendarPage(props: PageProps<"/kalender">) {
  const sp = await props.searchParams;
  const raw = typeof sp.tag === "string" ? sp.tag : "";
  const day = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  const events = await getEventsAhead();
  return (
    <>
      <Header />
      <CalendarView events={events} initialDay={day} demo={!hasSupabase} />
    </>
  );
}
