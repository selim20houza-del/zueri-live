import Link from "next/link";
import { CrewView } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getEvents } from "@/lib/data";
import { getLang } from "@/lib/lang";
import { getCrew } from "@/lib/social";
import { currentUser } from "@/lib/supabase/server";
import type { EventItem } from "@/lib/types";

export const metadata = { title: "Crew · Place to be" };

export default async function CrewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const de = (await getLang()) === "de";
  const [crew, user, events] = await Promise.all([getCrew(id), currentUser(), getEvents()]);
  if (!crew || !user)
    return <SocialPage title="Crew"><p className="note">{de ? "Diese Crew gibt es nicht, oder du bist nicht Mitglied." : "This crew doesn’t exist or you’re not a member."}</p><Link href="/crews" className="act soFind">{de ? "Zu meinen Crews" : "My crews"}</Link></SocialPage>;
  const map: Record<string, EventItem> = {};
  for (const e of events) if (crew.plans.some((p) => p.eventId === e.id)) map[e.id] = e;
  return (
    <SocialPage title={crew.name}>
      <CrewView crew={crew} me={user.id} events={map} />
    </SocialPage>
  );
}
