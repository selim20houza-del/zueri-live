import Link from "next/link";
import SocialPage from "@/components/SocialPage";
import { getLang } from "@/lib/lang";
import { getMyAccount } from "@/lib/follow";

export const metadata = { title: "Willkommen · Place to be" };

// Hierhin kommt man nach dem Klick auf den Link in der Bestätigungs-Mail
export default async function WelcomePage() {
  const de = (await getLang()) === "de";
  const acc = await getMyAccount();
  if (!acc)
    return (
      <SocialPage title={de ? "Willkommen" : "Welcome"}>
        <p className="note">{de ? "Bitte melde dich an." : "Please log in."}</p>
        <Link href="/login" className="act pri soFind">{de ? "Anmelden" : "Log in"}</Link>
      </SocialPage>
    );
  return (
    <SocialPage title={de ? "Willkommen bei Place to be!" : "Welcome to Place to be!"} sub={de ? "Deine E-Mail ist bestätigt, dein Konto ist bereit." : "Your email is confirmed, your account is ready."}>
      <div className="note ok">
        {acc.username
          ? (de ? <>Dein Benutzername ist <b>@{acc.username}</b>. Damit finden dich deine Freunde.</> : <>Your username is <b>@{acc.username}</b>. That’s how friends find you.</>)
          : (de ? "Wähl unter Freunde noch einen Benutzernamen, damit dich andere finden." : "Pick a username under Friends so others can find you.")}
      </div>
      <Link href="/freunde" className="act pri soFind" style={{ display: "block", textAlign: "center" }}>{de ? "Freunde finden und folgen" : "Find and follow friends"}</Link>
      <Link href="/entdecken" className="act soFind" style={{ display: "block", textAlign: "center" }}>{de ? "Events entdecken" : "Discover events"}</Link>
    </SocialPage>
  );
}
