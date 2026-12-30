import Header from "@/components/Header";
import { getLang } from "@/lib/lang";
import { shareMeta } from "@/lib/site";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import SubmitForm from "./SubmitForm";

export const metadata = shareMeta({ title: "Event einreichen · Place to be", description: "Trag dein Event in Zürich gratis ein. Nach kurzer Prüfung erscheint es auf der Karte.", path: "/submit" });

export default async function SubmitPage(props: PageProps<"/submit">) {
  const lang = await getLang();
  const { org } = await props.searchParams;
  // Mit Veranstalter-Konto (?org=<slug>): Veranstalter steht fest, Kontaktdaten aus dem Konto
  let account: { slug: string; name: string; email: string } | null = null;
  const user = await currentUser();
  const sb = await supabaseServer();
  if (sb && user && typeof org === "string") {
    const { data } = await sb.from("organizer_accounts").select("organizer_slug, contact_email, organizer:organizers(name)")
      .eq("user_id", user.id).eq("status", "approved").eq("organizer_slug", org).maybeSingle();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (data) account = { slug: data.organizer_slug, name: (data.organizer as any)?.name ?? org, email: data.contact_email };
  }
  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>{lang === "de" ? "Event einreichen" : "Submit an event"}</h2>
        <SubmitForm account={account} />
      </main>
    </>
  );
}
