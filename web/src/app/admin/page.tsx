import Link from "next/link";
import Header from "@/components/Header";
import { CAT_COLOR, dict } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { dateShort, timeOf } from "@/lib/time";
import { slugify } from "@/lib/slug";
import type { Category } from "@/lib/types";
import FlyerField from "@/components/FlyerField";
import SaveButton from "@/components/SaveButton";
import { ConfirmButton, LongList, VenueFields } from "./Controls";
import SetPassword from "./SetPassword";
import { pendingMedia, reviewMedia } from "@/lib/media";
import { approveOrganizerAccount, approveSubmission, rejectOrganizerAccount, rejectSubmission, revokeOrganizerAccount, setCrowdActual, setFlyer, setPull, unpublishEvent } from "./actions";

export const metadata = { title: "Admin · Place to be", robots: { index: false } };

// Admin-Bereich: eingereichte Events prüfen und freischalten (nur auf Deutsch).
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ vergeben?: string | string[] }> }) {
  const { vergeben } = await searchParams;
  const lang = await getLang();
  const t = dict(lang);
  const sb = await supabaseServer();
  if (!sb || !(await isAdmin())) {
    return (
      <>
        <Header />
        <main className="page dbody">
          <h2>Admin</h2>
          <p>{sb ? "Nur für Admins. Bitte melde dich mit einem Admin-Konto an." : "Die App läuft im Demo-Modus ohne Datenbank."}</p>
          {sb && <Link className="act pri" href="/admin/login">Admin-Anmeldung</Link>}
        </main>
      </>
    );
  }

  const now = new Date();
  const twoWeeksAgo = new Date(now.getTime() - 14 * 864e5).toISOString();
  const [{ data: subs }, { data: venues }, { data: events }, { data: past }, { data: patterns }] = await Promise.all([
    sb.from("submissions").select("*").eq("status", "pending").order("created_at"),
    sb.from("venues").select("id,name").order("name"),
    sb.from("events").select("id,title_de,starts_at,category,flyer_url,flyer_source,venue:venues(name)").eq("status", "published").gte("ends_at", now.toISOString()).order("starts_at").limit(400),
    sb.from("events").select("id,title_de,starts_at,category,crowd,crowd_actual,crowd_note").eq("status", "published").not("id", "like", "sample-%")
      .lt("ends_at", now.toISOString()).gte("ends_at", twoWeeksAgo).order("starts_at", { ascending: false }).limit(60),
    sb.from("crowd_patterns").select("*").in("kind", ["artist", "organizer"]).order("avg_crowd", { ascending: false, nullsFirst: false }).limit(40),
  ]);
  // Veranstalter-Konten (Migration 0023): fehlen die Tabellen noch, bleiben die Listen einfach leer
  const [{ data: accounts }, { data: orgs }, { data: artists }] = await Promise.all([
    sb.from("organizer_accounts").select("*").in("status", ["pending", "approved"]).order("created_at"),
    sb.from("organizers").select("slug,name").order("name"),
    sb.from("artists").select("slug,name").order("name"),
  ]);
  const pendingAccounts = (accounts ?? []).filter((a) => a.status === "pending");
  const activeAccounts = (accounts ?? []).filter((a) => a.status === "approved");
  const orgName = new Map((orgs ?? []).map((o) => [o.slug, o.name]));
  const artistName = new Map((artists ?? []).map((o) => [o.slug, o.name]));
  // Ältere Anfragen (vor Migration 0024) haben keine Art: dann Veranstalter
  const isArtist = (a: { kind?: string }) => a.kind === "artist";

  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>Admin</h2>
        {typeof vergeben === "string" && (
          <div className="note err" role="alert">Nicht freigegeben: Das Profil «{vergeben.slice(0, 80)}» gibt es schon. Gehört die Person wirklich dazu, wähle es in der Liste aus. Sonst gib einen anderen Namen ein.</div>
        )}
        <nav className="tiles adTiles" aria-label="Admin-Bereiche">
          <Link href="/admin/buero" className="tile" style={{ "--c": "var(--zh)" } as React.CSSProperties}><span aria-hidden>🧺</span><b>Büro</b><small>Dein KI-Team</small></Link>
          <Link href="/admin/marketing" className="tile" style={{ "--c": "var(--party)" } as React.CSSProperties}><span aria-hidden>📅</span><b>Marketing</b><small>Plan und Posts</small></Link>
          <Link href="/admin/nutzer" className="tile" style={{ "--c": "var(--popup)" } as React.CSSProperties}><span aria-hidden>👥</span><b>Nutzer</b><small>Alle Konten</small></Link>
        </nav>
        <nav className="row adJump" aria-label="Auf dieser Seite">
          <a className="chip" href="#pruefen">Zu prüfen {subs?.length ?? 0}</a>
          <a className="chip" href="#anfragen">Anfragen {pendingAccounts.length}</a>
          <a className="chip" href="#live">Live {events?.length ?? 0}</a>
          <a className="chip" href="#rueckblick">Rückblick</a>
          <a className="chip" href="#muster">Zugkraft</a>
        </nav>
        <SetPassword />
        <MediaQueue />
        <div className="sec" id="pruefen">Zu prüfen ({subs?.length ?? 0})</div>
        {!subs?.length && <p className="meta">Keine offenen Einreichungen.</p>}
        <div style={{ display: "grid", gap: 16 }}>
          {subs?.map((s) => (
            <div key={s.id} id={`sub-${s.id}`} className="card" style={{ "--c": CAT_COLOR[s.category as Category] } as React.CSSProperties}>
              <span className="tag"><i />{t.cat[s.category as Category]}{s.genres?.length ? " · " + s.genres.join(", ") : ""}</span>
              <b style={{ fontSize: 18 }}>{s.title}</b>
              <div className="meta">{dateShort(`${s.date}T12:00:00Z`, lang)}, {s.start_time}–{s.end_time} · {s.venue_name}, {s.venue_address}</div>
              <div className="meta">{s.organizer_name}{s.organizer_slug ? " ✓ Veranstalter-Konto" : ""} · {s.contact_name} ({s.contact_email}) · {s.price || "–"}</div>
              {!s.organizer_slug && orgName.has(slugify(s.organizer_name)) && (
                <div className="note err">«{orgName.get(slugify(s.organizer_name))}» gibt es schon, diese Einreichung kommt aber nicht von dessen Konto. Vor dem Freischalten kurz beim Veranstalter nachfragen.</div>
              )}
              {s.description && <p style={{ margin: 0 }}>{s.description}</p>}
              {s.lineup && <pre style={{ margin: 0, whiteSpace: "pre-wrap", font: "inherit" }}>{s.lineup}</pre>}
              {s.ticket_url && <a href={s.ticket_url} target="_blank" rel="noopener">{s.ticket_url}</a>}
              <details>
                <summary className="act">Freischalten…</summary>
                <form action={approveSubmission} className="form">
                  <input type="hidden" name="id" value={s.id} />
                  <VenueFields venues={venues ?? []} name={s.venue_name} address={s.venue_address} />
                  <div className="two">
                    <label>Titel Deutsch<input name="title_de" defaultValue={s.title} /></label>
                    <label>Titel Englisch<input name="title_en" /></label>
                  </div>
                  <label>Beschreibung Deutsch<textarea name="desc_de" defaultValue={s.description} /></label>
                  <label>Beschreibung Englisch<textarea name="desc_en" /></label>
                  <label>Preis Englisch <small>falls anders, z. B. „Free“</small><input name="price_en" /></label>
                  <FlyerField label="Flyer" hint="leer lassen = kein Flyer" defaultValue={s.flyer_url ?? ""} />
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
                  <SaveButton className="act pri">Freischalten</SaveButton>
                </form>
              </details>
              <form action={rejectSubmission}>
                <input type="hidden" name="id" value={s.id} />
                <ConfirmButton className="act full" ask="Wirklich ablehnen?">Ablehnen</ConfirmButton>
              </form>
            </div>
          ))}
        </div>

        <div className="sec" id="anfragen">Profil-Anfragen: Clubs und DJs ({pendingAccounts.length})</div>
        {!pendingAccounts.length && <p className="meta">Keine offenen Anfragen.</p>}
        <div style={{ display: "grid", gap: 16 }}>
          {pendingAccounts.map((a) => (
            <div key={a.id} className="card">
              <span className="tag" style={{ fontSize: 12 }}>{isArtist(a) ? "DJ / Artist" : "Club / Label"}</span>
              <b style={{ fontSize: 18 }}>{a.org_name}</b>
              <div className="meta">{a.contact_name} ({a.contact_email}) · {dateShort(a.created_at, lang)}</div>
              {a.proof && <div className="meta">Nachweis: {/^https?:\/\//.test(a.proof) ? <a href={a.proof} target="_blank" rel="noopener">{a.proof}</a> : a.proof}</div>}
              {a.message && <p style={{ margin: 0 }}>{a.message}</p>}
              <p className="meta" style={{ margin: 0 }}>Vor dem Freigeben kurz prüfen, ob die Person wirklich {isArtist(a) ? "dieser DJ / Artist ist" : "zum Club / Label gehört"} (z. B. per Instagram-Nachricht).</p>
              <form action={approveOrganizerAccount} className="form">
                <input type="hidden" name="id" value={a.id} />
                {isArtist(a) ? (
                  <label>DJ-Profil in der App
                    <select name="artist_slug" defaultValue={artists?.find((o) => o.name.toLowerCase() === a.org_name.toLowerCase())?.slug ?? ""}>
                      <option value="">Neu anlegen (Name unten)</option>
                      {artists?.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
                    </select>
                  </label>
                ) : (
                  <label>Veranstalter in der App
                    <select name="organizer_slug" defaultValue={orgs?.find((o) => o.name.toLowerCase() === a.org_name.toLowerCase())?.slug ?? ""}>
                      <option value="">Neu anlegen (Name unten)</option>
                      {orgs?.map((o) => <option key={o.slug} value={o.slug}>{o.name}</option>)}
                    </select>
                  </label>
                )}
                <label>Name, falls neu<input name="new_name" defaultValue={a.org_name} /></label>
                <SaveButton className="act pri">Konto freigeben</SaveButton>
              </form>
              <form action={rejectOrganizerAccount}>
                <input type="hidden" name="id" value={a.id} />
                <ConfirmButton className="act full" ask="Wirklich ablehnen?">Ablehnen</ConfirmButton>
              </form>
            </div>
          ))}
        </div>
        {activeAccounts.length > 0 && (
          <>
            <div className="sec">Aktive Konten: Clubs und DJs ({activeAccounts.length})</div>
            {activeAccounts.map((a) => (
              <form key={a.id} action={revokeOrganizerAccount} className="pev">
                <input type="hidden" name="id" value={a.id} />
                <span className="tag" style={{ fontSize: 12 }}>{isArtist(a) ? "DJ" : "Club"}</span>
                <span><b>{isArtist(a) ? (artistName.get(a.artist_slug) ?? a.artist_slug) : (orgName.get(a.organizer_slug) ?? a.organizer_slug)}</b><span className="meta">{a.contact_name} · {a.contact_email}</span></span>
                <ConfirmButton>Entziehen</ConfirmButton>
              </form>
            ))}
          </>
        )}

        <div className="sec" id="live">Live in der App ({events?.length ?? 0})</div>
        <LongList placeholder="Event, Ort oder Datum suchen" first={8} items={(events ?? []).map((e) => ({ key: e.id, text: [e.title_de, (e.venue as unknown as { name: string } | null)?.name, dateShort(e.starts_at, lang), t.cat[e.category as Category]].join(" "), node: (
          <div key={e.id} className="pev" style={{ "--c": CAT_COLOR[e.category as Category] } as React.CSSProperties}>
            <span className="time" style={{ fontSize: 15 }}>{timeOf(e.starts_at)}</span>
            <span>
              <span className="tag"><i />{dateShort(e.starts_at, lang)}</span>
              <Link href={`/events/${e.id}`}><b>{e.title_de}</b></Link>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              <span className="meta">{(e.venue as any)?.name}{e.flyer_url ? " · mit Flyer" : ""}</span>
              <details>
                <summary className="linkbtn">{e.flyer_url ? "Flyer ändern" : "Flyer hinzufügen"}</summary>
                <form action={setFlyer} className="form" style={{ marginTop: 6 }}>
                  <input type="hidden" name="id" value={e.id} />
                  <FlyerField label="Flyer" hint="leer = entfernen" defaultValue={e.flyer_url ?? ""} />
                  <label>Quelle <small>Seite, wo der Flyer steht (bei eigenem Bild leer lassen)</small><input name="flyer_source" type="url" defaultValue={e.flyer_source ?? ""} placeholder="https://" /></label>
                  <SaveButton className="act" />
                </form>
              </details>
            </span>
            <form action={unpublishEvent}>
              <input type="hidden" name="id" value={e.id} />
              <ConfirmButton>Offline nehmen</ConfirmButton>
            </form>
          </div>
        ) }))} />

        <div className="sec" id="rueckblick">Rückblick: Wie voll war es wirklich? ({past?.length ?? 0})</div>
        <p className="meta">Daraus lernt die App, welche DJs und Labels einen Abend füllen.</p>
        <LongList placeholder="Vergangenes Event suchen" first={5} items={(past ?? []).map((e) => ({ key: e.id, text: [e.title_de, dateShort(e.starts_at, lang)].join(" "), node: (
          <form key={e.id} action={setCrowdActual} className="pev" style={{ "--c": CAT_COLOR[e.category as Category] } as React.CSSProperties}>
            <input type="hidden" name="id" value={e.id} />
            <span className="time" style={{ fontSize: 15 }}>{dateShort(e.starts_at, lang)}</span>
            <span>
              <b>{e.title_de}</b>
              <span className="meta">Erwartet: {e.crowd ? t.crowdL[e.crowd] : "–"}{e.crowd_note ? ` · ${e.crowd_note}` : ""}</span>
              <span className="two" style={{ marginTop: 6 }}>
                <select name="crowd_actual" defaultValue={e.crowd_actual ?? ""} aria-label="Wie voll war es?">
                  <option value="">Unbekannt</option>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} · {t.crowdL[n]}</option>)}
                </select>
                <input name="crowd_note" defaultValue={e.crowd_note ?? ""} placeholder="Quelle, z. B. ausverkauft" aria-label="Quelle" />
              </span>
            </span>
            <SaveButton />
          </form>
        ) }))} />

        <div className="sec" id="muster">Andrang-Muster: DJs und Labels</div>
        <p className="meta">Aus vergangenen Abenden. «Vorschlag» gibt es ab 2 Abenden mit echtem Andrang. Zugkraft 4 = wenn er/sie auflegt, wird es voll.</p>
        {!patterns?.length && <p className="meta">Noch keine vergangenen Events.</p>}
        <LongList placeholder="DJ oder Label suchen" first={5} items={(patterns ?? []).map((p) => ({ key: p.kind + p.key, text: String(p.name ?? p.key), node: (
          <form key={p.kind + p.key} action={setPull} className="pev">
            <input type="hidden" name="kind" value={p.kind} />
            <input type="hidden" name="key" value={p.key} />
            <span className="tag" style={{ fontSize: 12 }}>{p.kind === "artist" ? "DJ" : "Label"}</span>
            <span>
              <b>{p.name ?? p.key}</b>
              <span className="meta">
                {p.events} Abende · Ø {p.avg_crowd ?? "–"}{p.events_measured ? ` · echt Ø ${p.avg_crowd_actual}` : ""}
                {p.suggested_pull ? ` · Vorschlag ${p.suggested_pull}` : ""}
              </span>
              <select name="pull" defaultValue={p.pull ?? ""} aria-label="Zugkraft" style={{ marginTop: 6 }}>
                <option value="">Zugkraft: keine</option>
                <option value="1">1 · klein</option>
                <option value="2">2 · normal</option>
                <option value="3">3 · zieht gut</option>
                <option value="4">4 · sicher voll</option>
              </select>
            </span>
            <SaveButton />
          </form>
        ) }))} />
      </main>
    </>
  );
}

/** Fotos und Videos von Gästen freigeben (Migration 0017) */
async function MediaQueue() {
  const list = await pendingMedia();
  if (!list.length) return null;
  return (
    <>
      <div className="sec">Fotos & Videos von Gästen ({list.length})</div>
      <div className="gmAdmin">
        {list.map((m) => (
          <div key={m.id} className="card">
            {m.kind === "photo" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <a href={m.url} target="_blank" rel="noopener"><img src={m.url} alt="" loading="lazy" /></a>
            ) : (
              <video src={m.url} controls playsInline preload="metadata" />
            )}
            <Link href={`/events/${m.eventId}`} className="meta">{m.eventTitle}</Link>
            <small className="meta">{m.credit}</small>
            <form action={reviewMedia}>
              <input type="hidden" name="id" value={m.id} />
              <button className="act pri" name="decision" value="approve">Freigeben</button>
              <button className="act" name="decision" value="reject">Ablehnen</button>
            </form>
          </div>
        ))}
      </div>
    </>
  );
}
