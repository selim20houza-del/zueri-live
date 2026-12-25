import { FriendsView, MyDetails, NeedLogin } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getLang } from "@/lib/lang";
import { getFriends, getMe } from "@/lib/social";
import { getFollowLists, getMyAccount } from "@/lib/follow";
import { PeopleView } from "@/components/Follow";
import { getInstagram } from "@/lib/instagram";
import { hasSupabase } from "@/lib/supabase/env";

export const metadata = { title: "Freunde · Place to be" };

export default async function FriendsPage() {
  const de = (await getLang()) === "de";
  const title = de ? "Freunde" : "Friends";
  if (!hasSupabase) return <SocialPage title={title}><p className="note">{de ? "Freunde gibt es nur in der echten App (nicht in der Vorschau mit Beispieldaten)." : "Friends are only available in the live app."}</p></SocialPage>;
  const me = await getMe();
  if (!me) return <SocialPage title={title}><NeedLogin text={de ? "Melde dich an, um Freunde hinzuzufügen und zu sehen, wohin sie gehen." : "Log in to add friends and see where they’re going."} /></SocialPage>;
  const [friends, instagram, acc, lists] = await Promise.all([getFriends(), getInstagram(), getMyAccount(), getFollowLists()]);
  return (
    <SocialPage title={title} sub={de ? "Folgt euch gegenseitig, dann seid ihr Freunde und seht, wohin ihr geht." : "Follow each other to become friends and see where you’re going."}>
      <MyDetails me={me} username={acc?.username ?? null} instagram={instagram} />
      <FriendsView me={me} friends={friends} />
      <PeopleView lists={lists} />
    </SocialPage>
  );
}
