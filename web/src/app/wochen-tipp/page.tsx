import Header from "@/components/Header";
import EventRows from "@/components/EventRows";
import { getEvents, toCard } from "@/lib/data";
import { dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { shareMeta } from "@/lib/site";
import { hasSupabase } from "@/lib/supabase/env";
import { weekendTop } from "@/lib/tipp";

export const metadata = shareMeta({ title: "Wochen-Tipp · Place to be", description: "Die 5 heissesten Partys fürs Wochenende in Zürich.", path: "/wochen-tipp" });

// Die 5 heissesten Partys fürs Wochenende. Hierhin führt die Push-Nachricht vom Donnerstag.
export default async function TippPage() {
  const lang = await getLang();
  const t = dict(lang);
  const top = weekendTop(await getEvents());
  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>🔥 {t.tipT}</h2>
        <p className="meta" style={{ marginTop: -6 }}>{t.tipS}</p>
        {top.length ? <EventRows events={top.map(toCard)} ranked /> : <p>{t.tipNone}</p>}
        {!hasSupabase && <p className="sample">{t.sample}</p>}
      </main>
    </>
  );
}
