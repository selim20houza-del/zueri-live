import Home from "@/components/Home";
import { getEvents, toCard } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata = { alternates: { canonical: "/" } };

// Startseite mit Kacheln; Liste und Karte liegen unter /entdecken
export default async function Start() {
  const events = (await getEvents()).map(toCard);
  return <Home events={events} demo={!hasSupabase} />;
}
