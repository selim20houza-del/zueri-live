import Link from "next/link";
import { CrewJoin, NeedLogin } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getLang } from "@/lib/lang";
import { crewInviteInfo, getMe } from "@/lib/social";

export const metadata = { title: "Crew-Einladung · Place to be" };

// Crew-Einladung: /c/<code>
export default async function CrewInvite({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const de = (await getLang()) === "de";
  const info = await crewInviteInfo(code);
  if (!info.crew)
    return <SocialPage title={de ? "Einladung" : "Invite"}><p className="note">{de ? "Dieser Crew-Link ist ungültig." : "This crew link is invalid."}</p></SocialPage>;
  const title = de ? `Crew «${info.crew.name}»` : `Crew “${info.crew.name}”`;
  const sub = (de ? "Dabei: " : "Members: ") + info.crew.members.join(", ");
  if (info.member) return <SocialPage title={title} sub={sub}><Link href={`/crews/${info.crew.id}`} className="act pri soFind">{de ? "Zur Crew" : "Open crew"}</Link></SocialPage>;
  if (!info.loggedIn) return <SocialPage title={title} sub={sub}><NeedLogin text={de ? "Melde dich an, um der Crew beizutreten." : "Log in to join the crew."} next={`/c/${code}`} /></SocialPage>;
  const me = await getMe();
  return (
    <SocialPage title={title} sub={sub}>
      <CrewJoin code={code} crewName={info.crew.name} myName={me?.name ?? null} />
    </SocialPage>
  );
}
