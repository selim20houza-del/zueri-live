import Link from "next/link";
import Header from "@/components/Header";
import { CAT_COLOR, dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { dateShort, timeOf } from "@/lib/time";
import type { Category } from "@/lib/types";
import { approveSubmission, rejectSubmission, unpublishEvent } from "./actions";

// Admin-Bereich: eingereichte Events prüfen und freischalten (nur auf Deutsch).
export default async function AdminPage() {
  const lang = await getLang();
  const t = dict(lang);
  const sb = await supabaseServer();
  if (!sb || !(await isAdmin())) {
    return (
      <>
        <Header />
        <div className="page dbody">
          <h2>Admin</h2>
          <p>{sb ? "Nur für Admins. Bitte melde dich mit einem Admin-Konto an." : "Die App läuft im Demo-Modus ohne Datenbank."}</p>
          {sb && <Link className="act pri" href="/login">{t.login}</Link>}
        </div>
      </>
    );
  }

  const [{ data: subs }, { data: venues }, { data: events }] = await Promise.all([
    sb.from("submissions").select("*").eq("status", "pending").order("created_at"),
    sb.from("venues").select("id,name").order("name"),
    sb.from("events").select("id,title_de,starts_at,category,venue:venues(name)").eq("status", "published").gte("ends_at", new Date().toISOString()).order("starts_at").limit(100),
  ]);

  return (
    <>
      <Header />
      <div className="page dbody">
        <h2>Admin</h2>
        <div className="sec">Zu prüfen ({subs?.length ?? 0})</div>
        {!subs?.length && <p className="meta">Keine offenen Einreichungen.</p>}
        <div style={{ display: "grid", gap: 16 }}>
          {subs?.map((s) => (
            <div key={s.id} className="card" style={{ "--c": CAT_COLOR[s.category as Category] } as React.CSSProperties}>
              <span className="tag"><i />{t.cat[s.category as Category]}{s.genres?.length ? " · " + s.genres.join(", ") : ""}</span>
              <b style={{ fontSize: 18 }}>{s.title}</b>
              <div className="meta">{s.date}, {s.start_time}–{s.end_time} · {s.venue_name}, {s.venue_address}</div>
              <div className="meta">{s.organizer_name} · {s.contact_name} ({s.contact_email}) · {s.price || "–"}</div>
              {s.description && <p style={{ margin: 0 }}>{s.description}</p>}
              {s.lineup && <pre style={{ margin: 0, whiteSpace: "pre-wrap", font: "inherit" }}>{s.lineup}</pre>}
              {s.ticket_url && <a href={s.ticket_url} target="_blank" rel="noopener">{s.ticket_url}</a>}
              <details>
                <summary style={{ cursor: "pointer", fontWeight: 700, padding: "8px 0" }}>Freischalten…</summary>
                <form action={approveSubmission} className="form">
                  <input type="hidden" name="id" value={s.id} />
                  <label>Ort
                    <select name="venue_id" defaultValue="">
                      <option value="">Neuer Ort (Koordinaten unten)</option>
                      {venues?.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                  </label>
                  <div className="two">
                    <label>Breitengrad <small>z. B. 47.3866</small><input name="lat" inputMode="decimal" /></label>
                    <label>Längengrad <small>z. B. 8.5180</small><input name="lng" inputMode="decimal" /></label>
                    <label>Quartier<input name="district" placeholder="Kreis 5" /></label>
                    <label>Haltestelle<input name="stop" placeholder="Hardbrücke" /></label>
                  </div>
                  <div className="two">
                    <label>Titel Deutsch<input name="title_de" defaultValue={s.title} /></label>
                    <label>Titel Englisch<input name="title_en" /></label>
                  </div>
                  <label>Beschreibung Deutsch<textarea name="desc_de" defaultValue={s.description} /></label>
                  <label>Beschreibung Englisch<textarea name="desc_en" /></label>
                  <label>Preis Englisch <small>falls anders, z. B. „Free“</small><input name="price_en" /></label>
                  <div className="two">
                    <label>Andrang (Hot-Ranking)
                      <select name="crowd" defaultValue="">
                        <option value="">Keine Einschätzung</option>
                        <option value="1">1 · Wenig Leute</option>
                        <option value="2">2 · Gut besucht</option>
                        <option value="3">3 · Voll</option>
                        <option value="4">4 · Sehr voll</option>
                      </select>
                    </label>
                    <label>Einlass ab <small>z. B. 18</small><input name="min_age" inputMode="numeric" /></label>
                    <label>Publikum ab Alter <small>z. B. 20</small><input name="age_from" inputMode="numeric" /></label>
                    <label>Publikum bis Alter <small>z. B. 28</small><input name="age_to" inputMode="numeric" /></label>
                  </div>
                  <button className="act pri">Freischalten</button>
                </form>
              </details>
              <form action={rejectSubmission}>
                <input type="hidden" name="id" value={s.id} />
                <button className="act" style={{ width: "100%" }}>Ablehnen</button>
              </form>
            </div>
          ))}
        </div>

        <div className="sec">Live in der App ({events?.length ?? 0})</div>
        {events?.map((e) => (
          <div key={e.id} className="pev" style={{ "--c": CAT_COLOR[e.category as Category] } as React.CSSProperties}>
            <span className="time" style={{ fontSize: 15 }}>{timeOf(e.starts_at)}</span>
            <span>
              <span className="tag"><i />{dateShort(e.starts_at, lang)}</span>
              <Link href={`/events/${e.id}`}><b>{e.title_de}</b></Link>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <span className="meta">{(e.venue as any)?.name}</span>
            </span>
            <form action={unpublishEvent}>
              <input type="hidden" name="id" value={e.id} />
              <button className="linkbtn">Offline nehmen</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
