import Link from "next/link";
import Header from "@/components/Header";
import CopyCaption from "../marketing/CopyCaption";
import { isAdmin } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

export const metadata = { title: "Nutzer · Place to be" };

type Prof = { id: string; name: string | null; username: string | null; newsletter: boolean };

// Konten und gespeicherte E-Mail-Adressen (nur für Admins). Die Adressen liegen bei Supabase Auth.
// Für News per E-Mail nur Leute anschreiben, die das Häkchen gesetzt haben.
export default async function UsersPage() {
  const db = supabaseService();
  if (!(await isAdmin()) || !db)
    return (<><Header /><main className="page dbody"><h2>Nutzer</h2><p>Nur für Admins.</p><Link className="act pri" href="/admin/login">Admin-Anmeldung</Link></main></>);

  const { data: list } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const users = list?.users ?? [];
  const { data: profs } = await db.from("profiles").select("id, name, username, newsletter");
  const p = new Map(((profs ?? []) as Prof[]).map((x) => [x.id, x]));
  const confirmed = users.filter((u) => u.email_confirmed_at);
  const news = confirmed.filter((u) => p.get(u.id)?.newsletter && u.email).map((u) => u.email!);
  const rows = [...users].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>Nutzer</h2>
        <Link href="/admin" className="linkbtn">← Admin</Link>
        <div className="pfStats" style={{ margin: "12px 0" }}>
          <div><b>{users.length}</b>Konten</div>
          <div><b>{confirmed.length}</b>bestätigt</div>
          <div><b>{news.length}</b>News per Mail</div>
        </div>
        <h3 className="pfH">E-Mails für News ({news.length})</h3>
        <p className="soHint">Nur bestätigte Adressen mit Einwilligung. Zum Kopieren in BCC oder ins Newsletter-Tool.</p>
        {news.length ? <CopyCaption text={news.join(", ")} label="Adressen kopieren" /> : <p className="meta">Noch niemand.</p>}
        <h3 className="pfH">Alle Konten</h3>
        <div className="pfList">
          {rows.map((u) => {
            const x = p.get(u.id);
            return (
              <div key={u.id} className="pfRow">
                <span className="fuName"><b>{x?.name || u.email}</b><small>{x?.username ? `@${x.username} · ` : ""}{u.email}</small></span>
                <small className="meta">{u.email_confirmed_at ? "✓ bestätigt" : "offen"}{x?.newsletter ? " · News" : ""}</small>
              </div>
            );
          })}
        </div>
      </main>
    </>
  );
}
