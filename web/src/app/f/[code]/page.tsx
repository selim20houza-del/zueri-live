import Link from "next/link";
import { InviteAccept, NeedLogin } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getLang } from "@/lib/lang";
import { getMe, inviteInfo } from "@/lib/social";

export const metadata = { title: "Einladung · Place to be" };

// Freundes-Einladung: /f/<code>
export default async function FriendInvite({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const de = (await getLang()) === "de";
  const info = await inviteInfo(code);
  if (!info.inviter)
    return <SocialPage title={de ? "Einladung" : "Invite"}><p className="note">{de ? "Dieser Einladungs-Link ist ungültig." : "This invite link is invalid."}</p></SocialPage>;
  const n = info.inviter.name;
  const title = de ? `${n} lädt dich ein` : `${n} invited you`;
  const sub = de ? "Werdet Freunde auf Place to be und seht, an welche Events ihr geht." : "Become friends on Place to be and see which events you’re going to.";
  if (!info.loggedIn) return <SocialPage title={title} sub={sub}><NeedLogin text={de ? "Melde dich an, dann seid ihr befreundet." : "Log in to become friends."} next={`/f/${code}`} /></SocialPage>;
  if (info.self) return <SocialPage title={de ? "Dein eigener Link" : "Your own link"}><p className="note">{de ? "Das ist dein Einladungs-Link. Schick ihn an Freunde." : "This is your invite link. Send it to friends."}</p><Link href="/freunde" className="act pri soFind">{de ? "Zu meinen Freunden" : "My friends"}</Link></SocialPage>;
  if (info.already) return <SocialPage title={de ? `Ihr seid schon befreundet` : "You’re already friends"}><Link href="/freunde" className="act pri soFind">{de ? "Zu meinen Freunden" : "My friends"}</Link></SocialPage>;
  const me = await getMe();
  return (
    <SocialPage title={title} sub={sub}>
      <InviteAccept code={code} inviter={info.inviter} myName={me?.name ?? null} />
    </SocialPage>
  );
}
