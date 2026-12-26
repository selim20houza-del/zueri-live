import Header from "@/components/Header";
import CalendarView from "@/components/CalendarView";
import { getEventsAhead, toCard } from "@/lib/data";
import { shareMeta } from "@/lib/site";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata = shareMeta({ title: "Kalender · Place to be", description: "Was läuft wann in Zürich? Events der nächsten drei Monate im Kalender.", path: "/kalender" });

// Monats-Kalender: pro Tag sehen, wie viele Events es gibt, und Wochen im Voraus planen.
// /kalender?tag=2026-12-31 öffnet direkt diesen Tag.
export default async function CalendarPage(props: PageProps<"/kalender">) {
  const sp = await props.searchParams;
  const raw = typeof sp.tag === "string" ? sp.tag : "";
  const day = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : null;
  const events = (await getEventsAhead()).map(toCard);
  return (
    <>
      <Header />
      <CalendarView events={events} initialDay={day} demo={!hasSupabase} />
    </>
  );
}
