import Explorer from "@/components/Explorer";
import { getEvents } from "@/lib/data";
import { hasSupabase } from "@/lib/supabase/env";

export default async function Home() {
  const events = await getEvents();
  return <Explorer events={events} demo={!hasSupabase} />;
}
