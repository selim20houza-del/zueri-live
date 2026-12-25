import Link from "next/link";
import EventRows from "@/components/EventRows";
import { FollowUserButton } from "@/components/Follow";
import { NeedLogin } from "@/components/Social";
import SocialPage from "@/components/SocialPage";
import { getEvents, toCard } from "@/lib/data";
import { getUserPage } from "@/lib/follow";
import { getLang } from "@/lib/lang";
import { currentUser } from "@/lib/supabase/server";

export const metadata = { title: "Profil · Place to be", robots: { index: false } };

// Profil einer Person: /u/<benutzername>. Folgen; Zusagen nur für Freunde (gegenseitig folgen).
export default async function UserProfile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const de = (await getLang()) === "de";
  const [me, page] = await Promise.all([currentUser(), getUserPage(username)]);
  if (!page) return <SocialPage title={de ? "Nicht gefunden" : "Not found"}><p className="note">{de ? "Dieses Profil gibt es nicht." : "This profile doesn’t exist."}</p></SocialPage>;
  // getEvents liefert nur kommende Events
  const going = page.going.length ? (await getEvents()).filter((e) => page.going.includes(e.id)) : [];

  return (
    <SocialPage title={page.name}>
      <div className="fuHead">
        <span className="pfAva" aria-hidden="true">{page.name.replace(/^@/, "")[0]?.toUpperCase()}</span>
        <div>
          {page.username && <div className="meta">@{page.username}</div>}
          <div className="fuCounts"><span><b>{page.followers}</b> {de ? "Follower" : page.followers === 1 ? "follower" : "followers"}</span><span><b>{page.following}</b> {de ? "folgt" : "following"}</span></div>
          {page.instagram && <a className="igLink" href={`https://instagram.com/${page.instagram}`} target="_blank" rel="noopener">Instagram @{page.instagram}</a>}
        </div>
      </div>

      {page.self ? (
        <Link href="/freunde" className="act soFind" style={{ display: "block", textAlign: "center" }}>{de ? "Das bist du. Zu Freunde & Follower" : "That’s you. Friends & followers"}</Link>
      ) : me ? (
        <div className="fuAct">
          <FollowUserButton user={page} />
          {page.followsMe && !page.iFollow && <span className="soHint">{de ? `${page.name} folgt dir. Folg zurück, dann seid ihr Freunde.` : `${page.name} follows you. Follow back to become friends.`}</span>}
        </div>
      ) : (
        <NeedLogin text={de ? `Melde dich an, um ${page.name} zu folgen.` : `Log in to follow ${page.name}.`} next={page.username ? `/u/${page.username}` : undefined} />
      )}

      <h3 className="pfH">{de ? "Geht hin" : "Going to"}</h3>
      {!page.friends ? (
        <p className="soPriv">{de ? "🔒 Wohin jemand geht, sehen nur Freunde. Freunde seid ihr, wenn ihr euch gegenseitig folgt." : "🔒 Only friends see where someone is going. You’re friends when you follow each other."}</p>
      ) : going.length ? (
        <EventRows events={going.map(toCard)} />
      ) : (
        <p className="meta">{de ? "Gerade keine Zusagen." : "No plans right now."}</p>
      )}
    </SocialPage>
  );
}
