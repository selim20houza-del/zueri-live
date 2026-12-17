import Link from "next/link";
import Header from "@/components/Header";
import type { Item, Level } from "@/lib/office/rounds";
import { TEAM } from "@/lib/office/team";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { runRoundNow } from "./actions";

export const metadata = { title: "Büro · Place to be" };

const LEVEL: Record<Level, { label: string; color: string }> = {
  ok: { label: "Alles gut", color: "#2ee6a6" },
  warn: { label: "Zu tun", color: "#ffd23a" },
  alert: { label: "Dringend", color: "#ff4d2e" },
};

type Row = { member: string; ran_at: string; trigger: string; status: Level; summary: string; items: Item[] };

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
        <div className="page dbody">
          <h2>Büro</h2>
          <p>Nur für Admins.</p>
        </div>
      </>
    );
  }

  const { data } = await sb.from("office_rounds").select("member,ran_at,trigger,status,summary,items").order("ran_at", { ascending: false }).limit(50);
  const latest = new Map<string, Row>();
  for (const r of (data ?? []) as Row[]) if (!latest.has(r.member)) latest.set(r.member, r);
  const open = [...latest.values()].reduce((s, r) => s + r.items.filter((i) => i.level !== "ok").length, 0);
  const last = data?.[0]?.ran_at as string | undefined;
  const canRun = Boolean(process.env.SUPABASE_SECRET_KEY);

  return (
    <>
      <Header />
      <div className="page dbody office">
        <Link href="/admin" className="linkbtn">← Admin</Link>
        <h2 style={{ marginBottom: 4 }}>Büro</h2>
        <p className="meta" style={{ marginTop: 0 }}>
          Dein KI-Team macht jeden Morgen eine Runde durch die App und meldet, was zu tun ist.
          {last ? ` Letzte Runde ${since(last)}.` : " Noch keine Runde gemacht."}
          {latest.size ? ` ${open ? `${open} offene Punkte.` : "Nichts offen."}` : ""}
        </p>
        <form action={runRoundNow}>
          <button className="act pri" style={{ width: "100%" }} disabled={!canRun}>Runde jetzt starten</button>
        </form>
        {!canRun && <p className="meta">Dafür fehlt in Vercel noch der geheime Supabase-Schlüssel (SUPABASE_SECRET_KEY).</p>}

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
      </div>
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
