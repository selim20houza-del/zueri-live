import Link from "next/link";
import Header from "@/components/Header";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { AUTO_FORMATS, carouselImages, isDue, MAX_TRIES, missing, zurichNow } from "@/lib/instagram/due";
import ConnectInstagram from "./ConnectInstagram";
import { deletePost, disconnectIg, retryAuto, savePost, setFreigabe, setPostStatus } from "./actions";
import CopyCaption from "./CopyCaption";
import { FORMAT, FORMATS, FREIGABE, freigabeOf, PLATFORM_LABEL, PLATFORMS, STATUS, STATUSES, type Post } from "./plan";

export const metadata = { title: "Marketing-Plan · Place to be", robots: { index: false } };

const TZ = "Europe/Zurich";
const todayZh = () => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
function dayLabel(d: string, today: string) {
  const date = new Date(`${d}T12:00:00Z`);
  const diff = Math.round((date.getTime() - new Date(`${today}T12:00:00Z`).getTime()) / 864e5);
  const s = new Intl.DateTimeFormat("de-CH", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).format(date);
  if (diff === 0) return `Heute, ${s}`;
  if (diff === 1) return `Morgen, ${s}`;
  return s;
}

// Marketing-Plan: welches Video oder Karussell wann gepostet wird. Nur für Admins.
export default async function MarketingPage() {
  const sb = await supabaseServer();
  if (!sb || !(await isAdmin())) {
    return (
      <>
        <Header />
        <main className="page dbody">
          <h2>Marketing-Plan</h2>
          <p>Nur für Admins.</p>
        </main>
      </>
    );
  }

  const { data, error } = await sb.from("marketing_posts").select("*").order("post_date").order("post_time", { nullsFirst: false });
  const posts = (data ?? []) as Post[];
  // Verbindung zu Instagram; ohne Migration 0027 gibt es die Tabelle noch nicht
  const { data: conn, error: connErr } = await sb.from("instagram_connection").select("username,expires_at,last_error").maybeSingle();
  const auto = !connErr && !!conn && new Date(conn.expires_at) > new Date();
  const today = todayZh();
  const done = (p: Post) => p.status === "gepostet" || p.status === "ausgelassen";
  const upcoming = posts.filter((p) => p.post_date >= today || !done(p));
  const past = posts.filter((p) => !upcoming.includes(p)).reverse();
  const next = upcoming.find((p) => !done(p) && freigabeOf(p) === "ok");
  const pending = posts.filter((p) => freigabeOf(p) === "offen" && !done(p));
  const count = (s: Post["status"]) => posts.filter((p) => p.status === s).length;

  const days = new Map<string, Post[]>();
  for (const p of upcoming.filter((x) => !pending.includes(x))) days.set(p.post_date, [...(days.get(p.post_date) ?? []), p]);

  return (
    <>
      <Header />
      <main className="page dbody mp">
        <Link href="/admin" className="linkbtn">← Admin</Link>
        <h2 style={{ marginBottom: 4 }}>Marketing-Plan</h2>
        <p className="meta" style={{ marginTop: 0 }}>Was wann auf Instagram, TikTok und WhatsApp kommt. Gepostet wird nur, was du freigegeben hast. Nur du siehst diese Seite.</p>

        {error && <p className="note">Die Tabelle fehlt noch in der Datenbank (Migration 0019). {error.message}</p>}

        {!connErr && (
          <details className="mpAuto" open={!auto}>
            <summary>
              <i className={auto ? "on" : ""} />
              {auto ? `Automatisch posten ist an (@${conn!.username})` : "Automatisch posten ist aus"}
            </summary>
            {auto ? (
              <>
                <p className="meta">Freigegebene Reels und Karussells mit Status «Fertig» gehen zur geplanten Zeit von selbst raus, meist innert 30 Minuten.</p>
                {conn!.last_error && <p className="mpErr">{conn!.last_error}</p>}
                <form action={disconnectIg}><button className="mpCopy">Ausschalten und Schlüssel löschen</button></form>
              </>
            ) : (
              <ConnectInstagram expired={!!conn} />
            )}
          </details>
        )}

        <div className="mpStats">
          {(["geplant", "fertig", "gepostet"] as const).map((s) => (
            <span key={s} style={{ "--s": STATUS[s].color } as React.CSSProperties}>
              <b>{count(s)}</b>
              {STATUS[s].label.replace(", bereit", "")}
            </span>
          ))}
        </div>

        {pending.length > 0 && (
          <section className="mpReview">
            <h3>Wartet auf dein OK ({pending.length})</h3>
            <p className="meta" style={{ margin: 0 }}>Schau dir jedes Video an und sag ok oder nein. Nur freigegebene Posts werden gepostet.</p>
            {pending.map((p) => <PostCard key={p.id} p={p} today={today} auto={auto} />)}
          </section>
        )}

        {next && (
          <div className="mpNext" style={{ "--c": FORMAT[next.format].color } as React.CSSProperties}>
            <small>Als Nächstes</small>
            <b>{FORMAT[next.format].emoji} {next.title}</b>
            <span className="meta">
              {dayLabel(next.post_date, today)}
              {next.post_time ? `, ${next.post_time.slice(0, 5)} Uhr` : ""} · {PLATFORM_LABEL[next.platform]}
            </span>
          </div>
        )}

        <details className="mpNew">
          <summary className="act pri">+ Neuer Post</summary>
          <PostForm today={today} auto={!connErr} />
        </details>

        {days.size === 0 && <p className="meta">Noch nichts geplant.</p>}
        {[...days].map(([d, list]) => (
          <section key={d} className="mpDay">
            <h3 className={d < today ? "late" : ""}>{dayLabel(d, today)}{d < today ? " · überfällig" : ""}</h3>
            {list.map((p) => <PostCard key={p.id} p={p} today={today} auto={auto} />)}
          </section>
        ))}

        {past.length > 0 && (
          <details className="mpPast">
            <summary className="linkbtn" style={{ cursor: "pointer" }}>Vergangene Posts ({past.length})</summary>
            {past.map((p) => (
              <div key={p.id}>
                <h3 className="mpPastDay">{dayLabel(p.post_date, today)}</h3>
                <PostCard p={p} today={today} auto={auto} />
              </div>
            ))}
          </details>
        )}
      </main>
    </>
  );
}

/** Ein Satz dazu, ob und wann dieser Post von selbst rausgeht */
function autoLine(p: Post): { text: string; bad?: boolean; retry?: boolean } | null {
  if (p.platform !== "instagram" || !AUTO_FORMATS.includes(p.format) || p.status !== "fertig" || p.freigabe !== "ok") return null;
  if ((p.auto_tries ?? 0) >= MAX_TRIES) return { text: `Automatisch posten hat ${MAX_TRIES}-mal nicht geklappt: ${p.auto_error ?? "unbekannter Fehler"}`, bad: true, retry: true };
  const gap = missing(p);
  if (gap) return { text: `Geht nicht automatisch raus: ${gap}.`, bad: true };
  if (p.auto_error) return { text: `Letzter Versuch: ${p.auto_error}. Wird nochmals versucht.`, bad: true };
  if (isDue(p)) return { text: "Geht in den nächsten Minuten automatisch raus." };
  if (`${p.post_date}T${p.post_time!.slice(0, 5)}` < zurichNow()) return { text: "Zeit verpasst. Neues Datum setzen, dann geht es automatisch raus.", bad: true };
  return { text: `Geht um ${p.post_time!.slice(0, 5)} Uhr automatisch raus.` };
}

function PostCard({ p, today, auto }: { p: Post; today: string; auto: boolean }) {
  const line = auto ? autoLine(p) : null;
  const f = FORMAT[p.format];
  const st = STATUS[p.status];
  const isDone = p.status === "gepostet" || p.status === "ausgelassen";
  const fg = freigabeOf(p);
  const images = p.format === "karussell" ? carouselImages(p.file_url) : [];
  const isVideo = !!p.file_url && /\.(mp4|mov|webm)(\?|$)/i.test(p.file_url);
  return (
    <article className={`mpPost${isDone ? " done" : ""}`} style={{ "--c": f.color, "--s": st.color } as React.CSSProperties}>
      <div className="mpTop">
        <span className="mpFmt">{f.emoji} {f.label}</span>
        <span className="meta">{p.post_time ? `${p.post_time.slice(0, 5)} · ` : ""}{PLATFORM_LABEL[p.platform]}</span>
        <span className="mpState"><i />{st.label}</span>
      </div>
      <b className="mpTitle">{p.title}</b>
      <span className={`mpFg mpFg-${fg}`} style={{ "--g": FREIGABE[fg].color } as React.CSSProperties}>
        {fg === "ok" ? "✓ " : fg === "nein" ? "✗ " : "⏳ "}{FREIGABE[fg].label}
        {p.freigabe_note ? ` · ${p.freigabe_note}` : ""}
      </span>
      {line && (
        <span className={line.bad ? "mpErr" : "meta"}>
          {line.bad ? "⚠️" : "🤖"} {line.text}
          {line.retry && (
            <form action={retryAuto} style={{ display: "inline" }}>
              <input type="hidden" name="id" value={p.id} /> <button className="linkbtn">Nochmals versuchen</button>
            </form>
          )}
        </span>
      )}
      {p.status === "gepostet" && p.auto_error && <span className="mpErr">{p.auto_error}</span>}
      {isVideo && !isDone && <video className="mpVideo" src={p.file_url!} controls playsInline preload="metadata" />}
      {images.length > 0 && !isDone && (
        <div className="mpImgs" tabIndex={0} role="group" aria-label={`${images.length} Bilder, seitlich wischen`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {images.map((src, i) => <img key={src} src={src} alt={`Bild ${i + 1} von ${images.length}`} width={1080} height={1350} loading="lazy" />)}
        </div>
      )}
      {p.file_name && (
        <span className="meta mpFile">
          📁 {p.file_url && !images.length ? <a href={p.file_url} target="_blank" rel="noreferrer">{p.file_name}</a> : p.file_name}
        </span>
      )}
      {!p.file_name && p.file_url && !images.length && <a className="meta mpFile" href={p.file_url} target="_blank" rel="noreferrer">📁 Datei öffnen</a>}
      {p.note && <span className="meta">{p.note}</span>}
      {p.caption && (
        <details className="mpCap">
          <summary className="linkbtn" style={{ cursor: "pointer" }}>Bildtext ansehen</summary>
          <p>{p.caption}</p>
        </details>
      )}
      {p.posted_url && <a className="linkbtn" href={p.posted_url} target="_blank" rel="noreferrer">Zum Post ↗</a>}
      {fg === "offen" && !isDone && (
        <div className="mpActs">
          <form action={setFreigabe}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="freigabe" value="ok" />
            <button className="mpDone">✓ Ok, darf raus</button>
          </form>
          <details className="mpNo">
            <summary className="mpCopy">✗ Nein</summary>
            <form action={setFreigabe} className="form">
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="freigabe" value="nein" />
              <input name="freigabe_note" maxLength={500} placeholder="Warum nicht? (optional)" />
              <button className="mpCopy">Ablehnen</button>
            </form>
          </details>
        </div>
      )}
      <div className="mpActs">
        {p.caption && !isDone && fg === "ok" && <CopyCaption text={p.caption} />}
        {!isDone && fg === "ok" && (
          <form action={setPostStatus}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value="gepostet" />
            <button className="mpDone">✓ Gepostet</button>
          </form>
        )}
        {fg !== "offen" && !(isDone && p.status === "gepostet") && (
          <form action={setFreigabe}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="freigabe" value="offen" />
            <button className="mpCopy">Freigabe zurücksetzen</button>
          </form>
        )}
        {isDone && fg === "ok" && (
          <form action={setPostStatus}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value={p.post_date >= today ? "fertig" : "geplant"} />
            <button className="mpCopy">Zurück in den Plan</button>
          </form>
        )}
      </div>
      <details className="mpEdit">
        <summary className="linkbtn" style={{ cursor: "pointer" }}>Bearbeiten</summary>
        <PostForm p={p} today={today} auto={p.ki_label !== undefined} />
        <form action={deletePost} className="mpDel">
          <input type="hidden" name="id" value={p.id} />
          <button className="linkbtn">Post löschen</button>
        </form>
      </details>
    </article>
  );
}

function PostForm({ p, today, auto }: { p?: Post; today: string; auto: boolean }) {
  return (
    <form action={savePost} className="form mpForm">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div className="mpRow">
        <label>Datum<input type="date" name="post_date" required defaultValue={p?.post_date ?? today} /></label>
        <label>Uhrzeit<input type="time" name="post_time" defaultValue={p?.post_time?.slice(0, 5) ?? "18:00"} /></label>
      </div>
      <div className="mpRow">
        <label>Format
          <select name="format" defaultValue={p?.format ?? "reel"}>
            {FORMATS.map((f) => <option key={f} value={f}>{FORMAT[f].label}</option>)}
          </select>
        </label>
        <label>Kanal
          <select name="platform" defaultValue={p?.platform ?? "instagram"}>
            {PLATFORMS.map((x) => <option key={x} value={x}>{PLATFORM_LABEL[x]}</option>)}
          </select>
        </label>
      </div>
      <label>Titel<input name="title" required maxLength={200} defaultValue={p?.title} placeholder="z. B. Reel: 3 Partys am Freitag" /></label>
      <label>Status
        <select name="status" defaultValue={p?.status ?? "geplant"}>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS[s].label}</option>)}
        </select>
      </label>
      <label>Bildtext (Caption)<textarea name="caption" defaultValue={p?.caption ?? ""} placeholder="Text und Hashtags für den Post" /></label>
      <label>Datei<input name="file_name" defaultValue={p?.file_name ?? ""} placeholder="z. B. marketing/reel-silvester.mp4" /></label>
      <label>Link zur Datei (Karussell: …/{"{01-10}"}.jpg)<input type="url" name="file_url" defaultValue={p?.file_url ?? ""} placeholder="https://…" /></label>
      <label>Link zum fertigen Post<input type="url" name="posted_url" defaultValue={p?.posted_url ?? ""} placeholder="https://instagram.com/p/…" /></label>
      {auto && (
        <>
          <input type="hidden" name="auto_fields" value="1" />
          <label className="mpCheck"><input type="checkbox" name="ki_label" defaultChecked={p?.ki_label ?? false} /> Enthält KI-Szenen (Instagram zeigt das KI-Label)</label>
        </>
      )}
      <label>Notiz<input name="note" defaultValue={p?.note ?? ""} /></label>
      <button className="act pri">{p ? "Speichern" : "Post eintragen"}</button>
    </form>
  );
}
