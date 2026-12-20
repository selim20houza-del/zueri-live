import { FriendsView, NeedLogin } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getLang } from "@/lib/lang";
import { getFriends, getMe } from "@/lib/social";
import { getInstagram } from "@/lib/instagram";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata = { title: "Freunde · Place to be" };

export default async function FriendsPage() {
  const de = (await getLang()) === "de";
  const title = de ? "Freunde" : "Friends";
  if (!hasSupabase) return <SocialPage title={title}><p className="note">{de ? "Freunde gibt es nur in der echten App (nicht in der Vorschau mit Beispieldaten)." : "Friends are only available in the live app."}</p></SocialPage>;
  const me = await getMe();
  if (!me) return <SocialPage title={title}><NeedLogin text={de ? "Melde dich an, um Freunde hinzuzufügen und zu sehen, wohin sie gehen." : "Log in to add friends and see where they’re going."} /></SocialPage>;
  const [friends, instagram] = await Promise.all([getFriends(), getInstagram()]);
  return (
    <SocialPage title={title} sub={de ? "Sieh, wohin deine Freunde gehen." : "See where your friends are going."}>
      <FriendsView me={me} friends={friends} instagram={instagram} />
    </SocialPage>
  );
}
