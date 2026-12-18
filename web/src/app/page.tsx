import Home from "@/components/Home";
import { getEvents } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";

// Startseite mit Kacheln; Liste und Karte liegen unter /entdecken
export default async function Start() {
  const events = await getEvents();
  return <Home events={events} demo={!hasSupabase} />;
}
