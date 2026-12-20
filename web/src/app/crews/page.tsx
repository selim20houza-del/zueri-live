import { CrewList, NeedLogin } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getLang } from "@/lib/lang";
import { getCrews } from "@/lib/social";
import { currentUser } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata = { title: "Crews · Place to be" };

export default async function CrewsPage() {
  const de = (await getLang()) === "de";
  const sub = de ? "Gruppen mit Freunden: Events vorschlagen und abstimmen, wer mitkommt." : "Groups of friends: suggest events and vote on who’s in.";
  if (!hasSupabase) return <SocialPage title="Crews" sub={sub}><p className="note">{de ? "Crews gibt es nur in der echten App (nicht in der Vorschau mit Beispieldaten)." : "Crews are only available in the live app."}</p></SocialPage>;
  if (!(await currentUser())) return <SocialPage title="Crews" sub={sub}><NeedLogin text={de ? "Melde dich an, um eine Crew zu erstellen." : "Log in to create a crew."} /></SocialPage>;
  const crews = await getCrews();
  return (
    <SocialPage title="Crews" sub={sub}>
      <CrewList crews={crews} />
    </SocialPage>
  );
}
