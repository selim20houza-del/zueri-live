import Link from "next/link";
import FlyerField from "@/components/FlyerField";
import Header from "@/components/Header";
import { CAT_COLOR, dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { dateShort, timeOf } from "@/lib/time";
import type { Category } from "@/lib/types";
import { organizerSetFlyer, organizerUpdateProfile } from "./actions";
import LoginFirst from "./LoginFirst";
import RequestForm from "./RequestForm";

export const metadata = { title: "Für Veranstalter · Place to be" };

const T = {
  de: {
    h: "Für Veranstalter", intro: "Mit einem Veranstalter-Konto trägst du die Events deines Clubs oder Labels selbst ein und lädst Flyer hoch. Neue Events prüfen wir kurz, bevor sie in der App erscheinen.",
    demo: "Die App läuft im Demo-Modus ohne Datenbank.", login: "Anmelden und Konto beantragen", req: "Konto beantragen",
    pending: "Deine Anfrage für «%» ist bei uns. Wir prüfen sie und schalten dein Konto frei, meistens innerhalb von 1 bis 2 Tagen.",
    rejected: "Deine letzte Anfrage konnten wir nicht freigeben. Schreib uns gern eine neue mit einem Nachweis (z. B. Instagram).",
    newEv: "+ Neues Event eintragen", profile: "Öffentliches Profil", edit: "Profil bearbeiten", aboutDe: "Über euch (Deutsch)", aboutEn: "Über euch (Englisch)",
    web: "Webseite", insta: "Instagram", save: "Speichern", upcoming: "Eure nächsten Events", noEv: "Noch keine Events in der App.",
    flyerAdd: "Flyer hinzufügen", flyerChg: "Flyer ändern", withFlyer: "mit Flyer", subs: "Eingereicht",
    st: { pending: "Wird geprüft", approved: "Freigeschaltet", rejected: "Nicht freigegeben" }, more: "Weitere Organisation hinzufügen",
  },
  en: {
    h: "For organisers", intro: "With an organiser account you add your club’s or label’s events yourself and upload flyers. We quickly review new events before they appear in the app.",
    demo: "The app is running in demo mode without a database.", login: "Log in and request an account", req: "Request an account",
    pending: "We received your request for “%”. We’ll review it and activate your account, usually within 1 to 2 days.",
    rejected: "We couldn’t approve your last request. Feel free to send a new one with proof (e.g. Instagram).",
    newEv: "+ Add a new event", profile: "Public profile", edit: "Edit profile", aboutDe: "About you (German)", aboutEn: "About you (English)",
    web: "Website", insta: "Instagram", save: "Save", upcoming: "Your next events", noEv: "No events in the app yet.",
    flyerAdd: "Add flyer", flyerChg: "Change flyer", withFlyer: "with flyer", subs: "Submitted",
    st: { pending: "In review", approved: "Published", rejected: "Not approved" }, more: "Add another organisation",
  },
};

type Account = { id: string; organizer_slug: string | null; org_name: string; status: string; created_at: string };

export default async function OrganizerHome() {
  const lang = await getLang();
  const t = T[lang];
  const tt = dict(lang);
  const sb = await supabaseServer();
  const user = await currentUser();

  const shell = (body: React.ReactNode) => (
    <>
      <Header />
      <div className="page dbody">
        <h2>{t.h}</h2>
        {body}
      </div>
    </>
  );

  if (!sb) return shell(<p>{t.demo}</p>);
  if (!user) return shell(<><p>{t.intro}</p><LoginFirst label={t.login} /></>);

  const email = String((await sb.auth.getClaims()).data?.claims?.email ?? "");
  const { data: accRaw } = await sb.from("organizer_accounts").select("id, organizer_slug, org_name, status, created_at").order("created_at", { ascending: false });
  const accounts = (accRaw ?? []) as Account[];
  const slugs = accounts.filter((a) => a.status === "approved" && a.organizer_slug).map((a) => a.organizer_slug!);
  const pending = accounts.find((a) => a.status === "pending");
  const lastRejected = !slugs.length && !pending && accounts[0]?.status === "rejected";

  if (!slugs.length) {
    return shell(
      <>
        <p>{t.intro}</p>
        {pending ? <div className="note ok">{t.pending.replace("%", pending.org_name)}</div> : (
          <>
            {lastRejected && <div className="note err">{t.rejected}</div>}
            <div className="sec">{t.req}</div>
            <RequestForm email={email} />
          </>
        )}
      </>,
    );
  }

  const now = new Date().toISOString();
  const [{ data: orgs }, { data: events }, { data: subs }] = await Promise.all([
    sb.from("organizers").select("slug, name, about_de, about_en, website, instagram").in("slug", slugs),
    sb.from("events").select("id, title_de, starts_at, category, flyer_url, organizer_slug, cancelled").in("organizer_slug", slugs)
      .eq("status", "published").gte("ends_at", now).order("starts_at").limit(100),
    sb.from("submissions").select("id, title, date, status, organizer_slug, event_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
  ]);

  return shell(
    <>
      {(orgs ?? []).map((o) => {
        const evs = (events ?? []).filter((e) => e.organizer_slug === o.slug);
        const mine = (subs ?? []).filter((s) => s.organizer_slug === o.slug);
        return (
          <section key={o.slug} className="orgHome">
            <div className="pfHead">
              <span className="pfAva" aria-hidden="true">{o.name[0]}</span>
              <div><h3 style={{ margin: 0 }}>{o.name}</h3><Link href={`/organizers/${o.slug}`} className="meta">{t.profile} →</Link></div>
            </div>
            <Link href={`/submit?org=${encodeURIComponent(o.slug)}`} className="act pri" style={{ display: "block", textAlign: "center" }}>{t.newEv}</Link>

            {mine.length > 0 && (
              <>
                <div className="sec">{t.subs}</div>
                <div className="pfList">
                  {mine.map((s) => (
                    <div key={s.id} className="pfRow">
                      <span><b>{s.title}</b><small>{s.date}</small></span>
                      <span className={`stTag st-${s.status}`}>{t.st[s.status as keyof typeof t.st] ?? s.status}</span>
                    </div>
                  ))}
                </div>
              </>
            )}

            <div className="sec">{t.upcoming} ({evs.length})</div>
            {!evs.length && <p className="meta">{t.noEv}</p>}
            {evs.map((e) => (
              <div key={e.id} className="pev" style={{ "--c": CAT_COLOR[e.category as Category] } as React.CSSProperties}>
                <span className="time" style={{ fontSize: 15 }}>{timeOf(e.starts_at)}</span>
                <span>
                  <span className="tag"><i />{dateShort(e.starts_at, lang)} · {tt.cat[e.category as Category]}</span>
                  <Link href={`/events/${e.id}`}><b>{e.title_de}</b></Link>
                  {e.flyer_url && <span className="meta">{t.withFlyer}</span>}
                  <details>
                    <summary className="linkbtn" style={{ cursor: "pointer" }}>{e.flyer_url ? t.flyerChg : t.flyerAdd}</summary>
                    <form action={organizerSetFlyer} className="form" style={{ marginTop: 6 }}>
                      <input type="hidden" name="id" value={e.id} />
                      <FlyerField label="Flyer" defaultValue={e.flyer_url ?? ""} />
                      <button className="act">{t.save}</button>
                    </form>
                  </details>
                </span>
                <span />
              </div>
            ))}

            <details style={{ marginTop: 12 }}>
              <summary className="act" style={{ cursor: "pointer", textAlign: "center", listStyle: "none" }}>{t.edit}</summary>
              <form action={organizerUpdateProfile} className="form" style={{ marginTop: 8 }}>
                <input type="hidden" name="slug" value={o.slug} />
                <label>{t.aboutDe}<textarea name="about_de" defaultValue={o.about_de ?? ""} maxLength={1000} /></label>
                <label>{t.aboutEn}<textarea name="about_en" defaultValue={o.about_en ?? ""} maxLength={1000} /></label>
                <div className="two">
                  <label>{t.web}<input name="website" type="url" defaultValue={o.website ?? ""} placeholder="https://" /></label>
                  <label>{t.insta}<input name="instagram" defaultValue={o.instagram ?? ""} placeholder="clubname" /></label>
                </div>
                <button className="act pri">{t.save}</button>
              </form>
            </details>
          </section>
        );
      })}
      {!pending && (
        <details style={{ marginTop: 24 }}>
          <summary className="linkbtn" style={{ cursor: "pointer" }}>{t.more}</summary>
          <RequestForm email={email} />
        </details>
      )}
    </>,
  );
}
