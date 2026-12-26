import Link from "next/link";
import SaveButton from "@/components/SaveButton";
import FlyerField from "@/components/FlyerField";
import Header from "@/components/Header";
import { CAT_COLOR, dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { shareMeta } from "@/lib/site";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { dateShort, timeOf } from "@/lib/time";
import { GENRES, type Category } from "@/lib/types";
import { artistUpdateProfile, organizerSetFlyer, organizerUpdateProfile } from "./actions";
import LoginFirst from "./LoginFirst";
import RequestForm from "./RequestForm";

export const metadata = shareMeta({ title: "Eigenes Profil · Place to be", description: "Clubs, Labels und DJs aus Zürich pflegen hier ihr eigenes Profil und ihre Events.", path: "/veranstalter" });

const T = {
  de: {
    h: "Eigenes Profil", intro: "Clubs, Labels, DJs und Artists können ein eigenes Profil beantragen. Wir prüfen jede Anfrage, erst danach erscheint das Profil in der App. Clubs tragen danach ihre Events selbst ein und laden Flyer hoch (neue Events prüfen wir kurz). DJs pflegen Bio, Musikrichtungen und Links.",
    demo: "Die App läuft im Demo-Modus ohne Datenbank.", login: "Anmelden und Konto beantragen", req: "Konto beantragen",
    pending: "Deine Anfrage für «%» ist bei uns. Wir prüfen sie und schalten dein Konto frei, meistens innerhalb von 1 bis 2 Tagen.",
    rejected: "Deine letzte Anfrage konnten wir nicht freigeben. Schreib uns gern eine neue mit einem Nachweis (z. B. Instagram).",
    newEv: "+ Neues Event eintragen", profile: "Öffentliches Profil", edit: "Profil bearbeiten", aboutDe: "Über euch (Deutsch)", aboutEn: "Über euch (Englisch)",
    web: "Webseite", insta: "Instagram", save: "Speichern", saving: "Speichert…", savedOk: "✓ Gespeichert", upcoming: "Eure nächsten Events", noEv: "Noch keine Events in der App.",
    flyerAdd: "Flyer hinzufügen", flyerChg: "Flyer ändern", withFlyer: "mit Flyer", subs: "Eingereicht",
    st: { pending: "Wird geprüft", approved: "Freigeschaltet", rejected: "Nicht freigegeben" }, more: "Weiteres Profil beantragen",
    djEdit: "DJ-Profil bearbeiten", bioDe: "Bio (Deutsch)", bioEn: "Bio (Englisch)", genres: "Musikrichtungen", origin: "Herkunft", originPh: "z. B. Zürich", djEvents: "Deine nächsten Auftritte", djNone: "Noch keine Auftritte in der App. Sag deinem Club, dass er dich im Line-up einträgt.",
  },
  en: {
    h: "Your own profile", intro: "Clubs, labels, DJs and artists can request their own profile. We review every request; only then does the profile appear in the app. Clubs then add their events themselves and upload flyers (we quickly review new events). DJs keep their bio, genres and links up to date.",
    demo: "The app is running in demo mode without a database.", login: "Log in and request an account", req: "Request an account",
    pending: "We received your request for “%”. We’ll review it and activate your account, usually within 1 to 2 days.",
    rejected: "We couldn’t approve your last request. Feel free to send a new one with proof (e.g. Instagram).",
    newEv: "+ Add a new event", profile: "Public profile", edit: "Edit profile", aboutDe: "About you (German)", aboutEn: "About you (English)",
    web: "Website", insta: "Instagram", save: "Save", saving: "Saving…", savedOk: "✓ Saved", upcoming: "Your next events", noEv: "No events in the app yet.",
    flyerAdd: "Add flyer", flyerChg: "Change flyer", withFlyer: "with flyer", subs: "Submitted",
    st: { pending: "In review", approved: "Published", rejected: "Not approved" }, more: "Request another profile",
    djEdit: "Edit DJ profile", bioDe: "Bio (German)", bioEn: "Bio (English)", genres: "Genres", origin: "From", originPh: "e.g. Zürich", djEvents: "Your next gigs", djNone: "No gigs in the app yet. Ask your club to add you to the line-up.",
  },
};

type Account = { id: string; organizer_slug: string | null; artist_slug?: string | null; org_name: string; status: string; created_at: string };

export default async function OrganizerHome() {
  const lang = await getLang();
  const t = T[lang];
  const tt = dict(lang);
  const sb = await supabaseServer();
  const user = await currentUser();

  const shell = (body: React.ReactNode) => (
    <>
      <Header />
      <main className="page dbody">
        <h2>{t.h}</h2>
        {body}
      </main>
    </>
  );

  if (!sb) return shell(<p>{t.demo}</p>);
  if (!user) return shell(<><p>{t.intro}</p><LoginFirst label={t.login} /></>);

  const email = String((await sb.auth.getClaims()).data?.claims?.email ?? "");
  const first = await sb.from("organizer_accounts").select("id, organizer_slug, artist_slug, org_name, status, created_at").order("created_at", { ascending: false });
  // Migration 0024 noch nicht eingespielt (artist_slug fehlt)
  const accRaw: unknown[] | null = first.error
    ? (await sb.from("organizer_accounts").select("id, organizer_slug, org_name, status, created_at").order("created_at", { ascending: false })).data
    : first.data;
  const accounts = (accRaw ?? []) as Account[];
  const slugs = accounts.filter((a) => a.status === "approved" && a.organizer_slug).map((a) => a.organizer_slug!);
  const djSlugs = accounts.filter((a) => a.status === "approved" && a.artist_slug).map((a) => a.artist_slug!);
  const pending = accounts.find((a) => a.status === "pending");
  const lastRejected = !slugs.length && !djSlugs.length && !pending && accounts[0]?.status === "rejected";

  if (!slugs.length && !djSlugs.length) {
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
  const [{ data: orgs }, { data: events }, { data: subs }, { data: djs }, { data: gigs }] = await Promise.all([
    sb.from("organizers").select("slug, name, about_de, about_en, website, instagram").in("slug", slugs),
    sb.from("events").select("id, title_de, starts_at, category, flyer_url, organizer_slug, cancelled").in("organizer_slug", slugs)
      .eq("status", "published").gte("ends_at", now).order("starts_at").limit(100),
    sb.from("submissions").select("id, title, date, status, organizer_slug, event_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(30),
    sb.from("artists").select("slug, name, bio_de, bio_en, genres, origin, instagram, soundcloud, spotify").in("slug", djSlugs),
    sb.from("event_artists").select("artist_slug, event:events!inner(id, title_de, starts_at, ends_at, category, status)").in("artist_slug", djSlugs)
      .eq("event.status", "published").gte("event.ends_at", now),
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
            <Link href={`/submit?org=${encodeURIComponent(o.slug)}`} className="act pri">{t.newEv}</Link>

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
                    <summary className="linkbtn">{e.flyer_url ? t.flyerChg : t.flyerAdd}</summary>
                    <form action={organizerSetFlyer} className="form" style={{ marginTop: 6 }}>
                      <input type="hidden" name="id" value={e.id} />
                      <FlyerField label="Flyer" defaultValue={e.flyer_url ?? ""} />
                      <SaveButton className="act" busy={t.saving} done={t.savedOk}>{t.save}</SaveButton>
                    </form>
                  </details>
                </span>
                <span />
              </div>
            ))}

            <details style={{ marginTop: 12 }}>
              <summary className="act">{t.edit}</summary>
              <form action={organizerUpdateProfile} className="form" style={{ marginTop: 8 }}>
                <input type="hidden" name="slug" value={o.slug} />
                <label>{t.aboutDe}<textarea name="about_de" defaultValue={o.about_de ?? ""} maxLength={1000} /></label>
                <label>{t.aboutEn}<textarea name="about_en" defaultValue={o.about_en ?? ""} maxLength={1000} /></label>
                <div className="two">
                  <label>{t.web}<input name="website" type="url" defaultValue={o.website ?? ""} placeholder="https://" /></label>
                  <label>{t.insta}<input name="instagram" defaultValue={o.instagram ?? ""} placeholder="clubname" /></label>
                </div>
                <SaveButton className="act pri" busy={t.saving} done={t.savedOk}>{t.save}</SaveButton>
              </form>
            </details>
          </section>
        );
      })}
      {(djs ?? []).map((a) => {
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        const mine = (gigs ?? []).filter((g) => g.artist_slug === a.slug).map((g) => g.event as any)
          .sort((x: { starts_at: string }, y: { starts_at: string }) => x.starts_at.localeCompare(y.starts_at));
        return (
          <section key={"dj-" + a.slug} className="orgHome">
            <div className="pfHead">
              <span className="pfAva" aria-hidden="true">{a.name[0]}</span>
              <div><h3 style={{ margin: 0 }}>{a.name}</h3><Link href={`/artists/${a.slug}`} className="meta">{t.profile} →</Link></div>
            </div>
            <div className="sec">{t.djEvents} ({mine.length})</div>
            {!mine.length && <p className="meta">{t.djNone}</p>}
            {mine.map((e: { id: string; title_de: string; starts_at: string; category: Category }) => (
              <Link key={e.id} href={`/events/${e.id}`} className="pev" style={{ "--c": CAT_COLOR[e.category] } as React.CSSProperties}>
                <span className="time" style={{ fontSize: 15 }}>{timeOf(e.starts_at)}</span>
                <span><span className="tag"><i />{dateShort(e.starts_at, lang)}</span><b>{e.title_de}</b></span>
                <span />
              </Link>
            ))}
            <details style={{ marginTop: 12 }} open={!a.bio_de}>
              <summary className="act">{t.djEdit}</summary>
              <form action={artistUpdateProfile} className="form" style={{ marginTop: 8 }}>
                <input type="hidden" name="slug" value={a.slug} />
                <label>{t.bioDe}<textarea name="bio_de" defaultValue={a.bio_de ?? ""} maxLength={1000} /></label>
                <label>{t.bioEn}<textarea name="bio_en" defaultValue={a.bio_en ?? ""} maxLength={1000} /></label>
                <span className="ffLabel">{t.genres}</span>
                <div className="genrePick">
                  {GENRES.map((g) => (
                    <label key={g} className="chip"><input type="checkbox" name="genres" value={g} defaultChecked={(a.genres ?? []).includes(g)} /> {g}</label>
                  ))}
                </div>
                <label>{t.origin}<input name="origin" defaultValue={a.origin ?? ""} placeholder={t.originPh} maxLength={60} /></label>
                <div className="two">
                  <label>{t.insta}<input name="instagram" defaultValue={a.instagram ?? ""} placeholder="djname" /></label>
                  <label>SoundCloud<input name="soundcloud" type="url" defaultValue={a.soundcloud ?? ""} placeholder="https://soundcloud.com/…" /></label>
                </div>
                <label>Spotify<input name="spotify" type="url" defaultValue={a.spotify ?? ""} placeholder="https://open.spotify.com/artist/…" /></label>
                <SaveButton className="act pri" busy={t.saving} done={t.savedOk}>{t.save}</SaveButton>
              </form>
            </details>
          </section>
        );
      })}
      {!pending && (
        <details style={{ marginTop: 24 }}>
          <summary className="linkbtn">{t.more}</summary>
          <RequestForm email={email} />
        </details>
      )}
    </>,
  );
}
