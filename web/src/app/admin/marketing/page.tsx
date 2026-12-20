import Link from "next/link";
import Header from "@/components/Header";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { deletePost, savePost, setPostStatus } from "./actions";
import CopyCaption from "./CopyCaption";
import { FORMAT, FORMATS, PLATFORM_LABEL, PLATFORMS, STATUS, STATUSES, type Post } from "./plan";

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
        <div className="page dbody">
          <h2>Marketing-Plan</h2>
          <p>Nur für Admins.</p>
        </div>
      </>
    );
  }

  const { data, error } = await sb.from("marketing_posts").select("*").order("post_date").order("post_time", { nullsFirst: false });
  const posts = (data ?? []) as Post[];
  const today = todayZh();
  const done = (p: Post) => p.status === "gepostet" || p.status === "ausgelassen";
  const upcoming = posts.filter((p) => p.post_date >= today || !done(p));
  const past = posts.filter((p) => !upcoming.includes(p)).reverse();
  const next = upcoming.find((p) => !done(p));
  const count = (s: Post["status"]) => posts.filter((p) => p.status === s).length;

  const days = new Map<string, Post[]>();
  for (const p of upcoming) days.set(p.post_date, [...(days.get(p.post_date) ?? []), p]);

  return (
    <>
      <Header />
      <div className="page dbody mp">
        <Link href="/admin" className="linkbtn">← Admin</Link>
        <h2 style={{ marginBottom: 4 }}>Marketing-Plan</h2>
        <p className="meta" style={{ marginTop: 0 }}>Was wann auf Instagram, TikTok und WhatsApp kommt. Nur du siehst diese Seite.</p>

        {error && <p className="note">Die Tabelle fehlt noch in der Datenbank (Migration 0019). {error.message}</p>}

        <div className="mpStats">
          {(["geplant", "fertig", "gepostet"] as const).map((s) => (
            <span key={s} style={{ "--s": STATUS[s].color } as React.CSSProperties}>
              <b>{count(s)}</b>
              {STATUS[s].label.replace(", bereit", "")}
            </span>
          ))}
        </div>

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
          <PostForm today={today} />
        </details>

        {days.size === 0 && <p className="meta">Noch nichts geplant.</p>}
        {[...days].map(([d, list]) => (
          <section key={d} className="mpDay">
            <h3 className={d < today ? "late" : ""}>{dayLabel(d, today)}{d < today ? " · überfällig" : ""}</h3>
            {list.map((p) => <PostCard key={p.id} p={p} today={today} />)}
          </section>
        ))}

        {past.length > 0 && (
          <details className="mpPast">
            <summary className="linkbtn" style={{ cursor: "pointer" }}>Vergangene Posts ({past.length})</summary>
            {past.map((p) => (
              <div key={p.id}>
                <h3 className="mpPastDay">{dayLabel(p.post_date, today)}</h3>
                <PostCard p={p} today={today} />
              </div>
            ))}
          </details>
        )}
      </div>
    </>
  );
}

function PostCard({ p, today }: { p: Post; today: string }) {
  const f = FORMAT[p.format];
  const st = STATUS[p.status];
  const isDone = p.status === "gepostet" || p.status === "ausgelassen";
  return (
    <article className={`mpPost${isDone ? " done" : ""}`} style={{ "--c": f.color, "--s": st.color } as React.CSSProperties}>
      <div className="mpTop">
        <span className="mpFmt">{f.emoji} {f.label}</span>
        <span className="meta">{p.post_time ? `${p.post_time.slice(0, 5)} · ` : ""}{PLATFORM_LABEL[p.platform]}</span>
        <span className="mpState"><i />{st.label}</span>
      </div>
      <b className="mpTitle">{p.title}</b>
      {p.file_name && (
        <span className="meta mpFile">
          📁 {p.file_url ? <a href={p.file_url} target="_blank" rel="noreferrer">{p.file_name}</a> : p.file_name}
        </span>
      )}
      {!p.file_name && p.file_url && <a className="meta mpFile" href={p.file_url} target="_blank" rel="noreferrer">📁 Datei öffnen</a>}
      {p.note && <span className="meta">{p.note}</span>}
      {p.caption && (
        <details className="mpCap">
          <summary className="linkbtn" style={{ cursor: "pointer" }}>Bildtext ansehen</summary>
          <p>{p.caption}</p>
        </details>
      )}
      {p.posted_url && <a className="linkbtn" href={p.posted_url} target="_blank" rel="noreferrer">Zum Post ↗</a>}
      <div className="mpActs">
        {p.caption && !isDone && <CopyCaption text={p.caption} />}
        {!isDone && (
          <form action={setPostStatus}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value="gepostet" />
            <button className="mpDone">✓ Gepostet</button>
          </form>
        )}
        {isDone && (
          <form action={setPostStatus}>
            <input type="hidden" name="id" value={p.id} />
            <input type="hidden" name="status" value={p.post_date >= today ? "fertig" : "geplant"} />
            <button className="mpCopy">Zurück in den Plan</button>
          </form>
        )}
      </div>
      <details className="mpEdit">
        <summary className="linkbtn" style={{ cursor: "pointer" }}>Bearbeiten</summary>
        <PostForm p={p} today={today} />
        <form action={deletePost} className="mpDel">
          <input type="hidden" name="id" value={p.id} />
          <button className="linkbtn">Post löschen</button>
        </form>
      </details>
    </article>
  );
}

function PostForm({ p, today }: { p?: Post; today: string }) {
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
      <label>Link zur Datei<input type="url" name="file_url" defaultValue={p?.file_url ?? ""} placeholder="https://…" /></label>
      <label>Link zum fertigen Post<input type="url" name="posted_url" defaultValue={p?.posted_url ?? ""} placeholder="https://instagram.com/p/…" /></label>
      <label>Notiz<input name="note" defaultValue={p?.note ?? ""} /></label>
      <button className="act pri">{p ? "Speichern" : "Post eintragen"}</button>
    </form>
  );
}
