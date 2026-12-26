import Link from "next/link";
import Header from "@/components/Header";
import type { Item, Level } from "@/lib/office/rounds";
import { member, TEAM } from "@/lib/office/team";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { runRoundNow, setTaskDone } from "./actions";

export const metadata = { title: "Büro · Place to be" };

const LEVEL: Record<Level, { label: string; color: string }> = {
  ok: { label: "Alles gut", color: "#2ee6a6" },
  warn: { label: "Zu tun", color: "#ffd23a" },
  alert: { label: "Dringend", color: "#ff4d2e" },
};

type Row = { member: string; ran_at: string; trigger: string; status: Level; summary: string; items: Item[] };
type Task = { id: number; member: string; title: string; detail: string | null; href: string | null; level: Level; created_at: string; done_at: string | null; done_by: string | null };
const RANK: Record<Level, number> = { alert: 0, warn: 1, ok: 2 };

function since(iso: string) {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return "gerade eben";
  if (min < 60) return `vor ${min} Min.`;
  const h = Math.round(min / 60);
  return h < 48 ? `vor ${h} Std.` : `vor ${Math.round(h / 24)} Tagen`;
}

// Digitales Büro: die KI-Mitarbeiterinnen und ihre letzten Runden (nur für Admins).
export default async function OfficePage() {
  const sb = await supabaseServer();
  if (!sb || !(await isAdmin())) {
    return (
      <>
        <Header />
        <main className="page dbody">
          <h2>Büro</h2>
          <p>Nur für Admins.</p>
        </main>
      </>
    );
  }

  const [{ data }, { data: openData }, { data: doneData }] = await Promise.all([
    sb.from("office_rounds").select("member,ran_at,trigger,status,summary,items").order("ran_at", { ascending: false }).limit(50),
    sb.from("office_tasks").select("id,member,title,detail,href,level,created_at,done_at,done_by").is("done_at", null).limit(200),
    sb.from("office_tasks").select("id,member,title,detail,href,level,created_at,done_at,done_by").not("done_at", "is", null).order("done_at", { ascending: false }).limit(10),
  ]);
  const basket = ((openData ?? []) as Task[]).sort((a, b) => RANK[a.level] - RANK[b.level] || a.created_at.localeCompare(b.created_at));
  const doneTasks = (doneData ?? []) as Task[];
  const latest = new Map<string, Row>();
  for (const r of (data ?? []) as Row[]) if (!latest.has(r.member)) latest.set(r.member, r);
  const open = [...latest.values()].reduce((s, r) => s + r.items.filter((i) => i.level !== "ok").length, 0);
  const last = data?.[0]?.ran_at as string | undefined;
  const canRun = Boolean(process.env.SUPABASE_SECRET_KEY);

  return (
    <>
      <Header />
      <main className="page dbody office">
        <Link href="/admin" className="linkbtn">← Admin</Link>
        <h2 style={{ marginBottom: 4 }}>Büro</h2>
        <p className="meta" style={{ marginTop: 0 }}>
          Dein KI-Team macht jeden Morgen eine Runde durch die App und meldet, was zu tun ist.
          {last ? ` Letzte Runde ${since(last).replace(/\.$/, "")}.` : " Noch keine Runde gemacht."}
          {latest.size ? ` ${open ? `${open} offene Punkte.` : "Nichts offen."}` : ""}
        </p>
        <form action={runRoundNow}>
          <button className="act pri" style={{ width: "100%" }} disabled={!canRun}>Runde jetzt starten</button>
        </form>
        {!canRun && <p className="meta">Dafür fehlt in Vercel noch der geheime Supabase-Schlüssel (SUPABASE_SECRET_KEY).</p>}

        <section className="basket" id="korb">
          <h3>
            🧺 Dein Korb <span className="basketCount">{basket.length}</span>
          </h3>
          <p className="meta" style={{ margin: 0 }}>
            Hier legt dein Team ab, was du selbst machen musst. Hak ab, was erledigt ist. Löst sich ein Problem von selbst, nimmt das Team die Aufgabe wieder heraus.
          </p>
          {basket.length ? (
            <ul className="taskList">
              {basket.map((t) => <TaskRow key={t.id} t={t} />)}
            </ul>
          ) : (
            <p className="basketEmpty">{latest.size ? "Leer. Nichts für dich zu tun 🎉" : "Noch leer. Starte eine Runde, dann füllt dein Team den Korb."}</p>
          )}
          {doneTasks.length > 0 && (
            <details>
              <summary className="linkbtn" style={{ cursor: "pointer" }}>Zuletzt erledigt ({doneTasks.length})</summary>
              <ul className="taskList">
                {doneTasks.map((t) => <TaskRow key={t.id} t={t} />)}
              </ul>
            </details>
          )}
        </section>

        <div className="desks">
          {TEAM.map((m) => {
            const r = latest.get(m.id);
            const lv = LEVEL[r?.status ?? "ok"];
            const todo = r?.items.filter((i) => i.level !== "ok") ?? [];
            const info = r?.items.filter((i) => i.level === "ok") ?? [];
            return (
              <section key={m.id} className="desk" style={{ "--c": m.color } as React.CSSProperties}>
                <div className="deskHead">
                  <span className="deskAv" aria-hidden>{m.name[0]}</span>
                  <span style={{ minWidth: 0 }}>
                    <b className="deskName">{m.name}</b>
                    <span className="meta">{m.role}</span>
                  </span>
                  {r && (
                    <span className="deskState" style={{ "--s": lv.color } as React.CSSProperties}>
                      <i />{lv.label}
                    </span>
                  )}
                </div>
                {r ? (
                  <>
                    <p className="deskSum">{r.summary}</p>
                    {todo.length > 0 && (
                      <ul className="deskList">
                        {todo.map((i, k) => <Entry key={k} item={i} />)}
                      </ul>
                    )}
                    {info.length > 0 && (
                      <details>
                        <summary className="linkbtn" style={{ cursor: "pointer" }}>{todo.length ? `${info.length} ${info.length === 1 ? "weitere Info" : "weitere Infos"}` : `${info.length === 1 ? "1 Info" : `${info.length} Infos`} ansehen`}</summary>
                        <ul className="deskList">
                          {info.map((i, k) => <Entry key={k} item={i} />)}
                        </ul>
                      </details>
                    )}
                    <span className="meta deskTime">Runde {since(r.ran_at)}{r.trigger === "manual" ? " (von Hand)" : ""}</span>
                  </>
                ) : (
                  <p className="meta">Noch keine Runde.</p>
                )}
                <details>
                  <summary className="linkbtn" style={{ cursor: "pointer" }}>Was macht {m.name}?</summary>
                  <p className="meta" style={{ margin: "6px 0 0" }}>{m.job}</p>
                </details>
              </section>
            );
          })}
        </div>
        <p className="meta">Die Mitarbeiterinnen sind KI-Figuren mit festen Prüfregeln, keine echten Personen. Die Such-Agenten im claude.ai-Projekt arbeiten weiter wie bisher.</p>
      </main>
    </>
  );
}

function Entry({ item }: { item: Item }) {
  const dot = <i style={{ background: LEVEL[item.level].color }} />;
  return (
    <li>
      {dot}
      {item.href ? <Link href={item.href}>{item.text}</Link> : <span>{item.text}</span>}
    </li>
  );
}

function TaskRow({ t }: { t: Task }) {
  const m = member(t.member);
  const done = t.done_at !== null;
  return (
    <li className={`task${done ? " done" : ""}`} style={{ "--c": m?.color ?? "#888", "--s": LEVEL[t.level].color } as React.CSSProperties}>
      <form action={setTaskDone}>
        <input type="hidden" name="id" value={t.id} />
        <input type="hidden" name="done" value={done ? "0" : "1"} />
        <button className="taskCheck" aria-label={done ? "Zurück in den Korb" : "Erledigt"} title={done ? "Zurück in den Korb" : "Erledigt"}>
          {done ? "✓" : ""}
        </button>
      </form>
      <span className="taskBody">
        {t.href ? <Link href={t.href} className="taskTitle">{t.title}</Link> : <b className="taskTitle">{t.title}</b>}
        {t.detail && <span className="meta">{t.detail}</span>}
        <span className="taskFrom">
          <i className="taskAv" aria-hidden>{m?.name[0]}</i>
          {done
            ? `${t.done_by === "auto" ? "Hat sich erledigt" : "Von dir erledigt"} ${since(t.done_at!)}`
            : `Von ${m?.name ?? t.member} · ${since(t.created_at)}${t.level === "alert" ? " · dringend" : ""}`}
        </span>
      </span>
    </li>
  );
}
