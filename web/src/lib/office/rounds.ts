import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dateShort, zurichDay } from "@/lib/time";
import type { MemberId } from "./team";

/**
 * Die Runden der KI-Mitarbeiterinnen. Jede Runde liest die Datenbank, prüft feste Regeln
 * und gibt einen kurzen Bericht zurück. Gespeichert wird er in office_rounds (siehe Migration 0012).
 */
export type Level = "ok" | "warn" | "alert";
export type Item = { text: string; href?: string; level: Level };
export type Round = { member: MemberId; status: Level; summary: string; items: Item[]; stats: Record<string, number> };

const H = 3600e3;
const D = 24 * H;
const worst = (items: Item[]): Level =>
  items.some((i) => i.level === "alert") ? "alert" : items.some((i) => i.level === "warn") ? "warn" : "ok";
const ago = (iso: string | null | undefined) => (iso ? (Date.now() - new Date(iso).getTime()) / H : Infinity);
const hrs = (h: number) => (h === Infinity ? "nie" : h < 48 ? `vor ${Math.round(h)} Std.` : `vor ${Math.round(h / 24)} Tagen`);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
const n = (x: number, one: string, many: string) => `${x} ${x === 1 ? one : many}`;

type Sb = SupabaseClient;

/** Tatjana, Empfang: neue Einreichungen vorprüfen */
async function tatjana(sb: Sb): Promise<Round> {
  const now = new Date();
  const [{ data: subs, error }, { data: venues }, { data: events }] = await Promise.all([
    sb.from("submissions").select("id,created_at,title,date,start_time,venue_name,organizer_name,category,lineup,ticket_url,price").eq("status", "pending").order("created_at"),
    sb.from("venues").select("name"),
    sb.from("events").select("id,title_de,starts_at").eq("status", "published").gte("ends_at", now.toISOString()),
  ]);
  if (error) throw error;
  const venueNames = new Set((venues ?? []).map((v) => norm(v.name)));
  const items: Item[] = [];
  for (const s of subs ?? []) {
    const issues: string[] = [];
    const waiting = ago(s.created_at);
    if (s.date < zurichDay(now)) issues.push("Datum ist schon vorbei");
    if (!venueNames.has(norm(s.venue_name))) issues.push("neuer Ort, Koordinaten nötig");
    if (s.category === "party" && !s.lineup?.trim()) issues.push("kein Line-up");
    if (!s.ticket_url && !s.price) issues.push("weder Preis noch Ticketlink");
    const dup = (events ?? []).find((e) => zurichDay(new Date(e.starts_at)) === s.date && norm(e.title_de).includes(norm(s.title).slice(0, 12)));
    if (dup) issues.push(`gibt es vielleicht schon: «${dup.title_de}»`);
    const level: Level = waiting > 48 || s.date < zurichDay(now) ? "alert" : "warn";
    items.push({
      text: `«${s.title}» von ${s.organizer_name} (${s.date}), wartet ${hrs(waiting).replace("vor ", "seit ")}${issues.length ? ": " + issues.join(", ") : ": sieht vollständig aus"}`,
      href: `/admin#sub-${s.id}`,
      level,
    });
  }
  const count = subs?.length ?? 0;
  return {
    member: "tatjana",
    status: worst(items),
    summary: count ? `${n(count, "Einreichung wartet", "Einreichungen warten")} auf Freigabe.` : "Keine offenen Einreichungen. Alles erledigt.",
    items,
    stats: { offen: count },
  };
}

/** Natascha, Qualität & Redaktion: Events der nächsten 14 Tage */
async function natascha(sb: Sb): Promise<Round> {
  const now = new Date();
  const until = new Date(now.getTime() + 14 * D).toISOString();
  const { data, error } = await sb
    .from("events")
    .select("id,title_de,title_en,category,starts_at,ends_at,flyer_url,ticket_url,is_free,checked_at,cancelled,event_artists(artist_slug)")
    .eq("status", "published")
    .gte("ends_at", now.toISOString())
    .lte("starts_at", until)
    .order("starts_at");
  if (error) throw error;
  const ev = (data ?? []).filter((e) => !e.cancelled);
  const items: Item[] = [];
  const when = (e: { starts_at: string }) => dateShort(e.starts_at, "de");

  for (const e of ev) {
    if (new Date(e.ends_at) <= new Date(e.starts_at)) items.push({ text: `«${e.title_de}» (${when(e)}): Ende liegt vor dem Beginn`, href: `/events/${e.id}`, level: "alert" });
  }
  const soon = ev.filter((e) => new Date(e.starts_at).getTime() - now.getTime() < 24 * H && ago(e.checked_at) > 30);
  for (const e of soon) items.push({ text: `«${e.title_de}» (${when(e)}) beginnt bald und wurde noch nicht vom Tages-Check geprüft`, href: `/events/${e.id}`, level: "warn" });
  const noLineup = ev.filter((e) => (e.category === "party" || e.category === "concert") && !e.event_artists?.length);
  for (const e of noLineup.slice(0, 8)) items.push({ text: `«${e.title_de}» (${when(e)}): kein Line-up`, href: `/events/${e.id}`, level: "warn" });
  if (noLineup.length > 8) items.push({ text: `… und ${noLineup.length - 8} weitere ohne Line-up`, level: "warn" });

  const noFlyer = ev.filter((e) => !e.flyer_url).length;
  const noTicket = ev.filter((e) => !e.ticket_url && !e.is_free).length;
  const noEn = ev.filter((e) => !e.title_en?.trim()).length;
  if (noTicket) items.push({ text: `${n(noTicket, "Event", "Events")} ohne Ticketlink, obwohl nicht gratis`, level: "ok" });
  if (noFlyer) items.push({ text: `${n(noFlyer, "Event", "Events")} ohne Flyer`, level: "ok" });
  if (noEn) items.push({ text: `${n(noEn, "Event", "Events")} ohne englischen Titel`, level: "ok" });

  const status = worst(items);
  return {
    member: "natascha",
    status,
    summary: `${n(ev.length, "Event", "Events")} in den nächsten 14 Tagen geprüft. ${status === "ok" ? "Nichts Dringendes." : `${items.filter((i) => i.level !== "ok").length} Punkte zu erledigen.`}`,
    items,
    stats: { events: ev.length, ohneLineup: noLineup.length, ohneFlyer: noFlyer },
  };
}

/** Valentina, Verkauf & Partner: Veranstalter ohne Konto mit vielen Events */
async function valentina(sb: Sb): Promise<Round> {
  const now = new Date();
  const [{ data: orgs, error }, { data: evs }] = await Promise.all([
    sb.from("organizers").select("slug,name,pull,owner_id,website,instagram"),
    sb.from("events").select("organizer_slug").eq("status", "published").gte("ends_at", now.toISOString()).lte("starts_at", new Date(now.getTime() + 30 * D).toISOString()),
  ]);
  if (error) throw error;
  const count = new Map<string, number>();
  for (const e of evs ?? []) count.set(e.organizer_slug, (count.get(e.organizer_slug) ?? 0) + 1);
  const noOwner = (orgs ?? []).filter((o) => !o.owner_id);
  const leads = noOwner
    .map((o) => ({ ...o, upcoming: count.get(o.slug) ?? 0 }))
    .filter((o) => o.upcoming >= 2 || (o.pull ?? 0) >= 3)
    .sort((a, b) => b.upcoming - a.upcoming || (b.pull ?? 0) - (a.pull ?? 0))
    .slice(0, 8);
  const items: Item[] = leads.map((o) => ({
    text: `${o.name}: ${n(o.upcoming, "Event", "Events")} in 30 Tagen${o.pull ? ` · Zugkraft ${o.pull}` : ""}${o.instagram ? " · Instagram" : ""}${o.website ? " · Webseite" : ""}`,
    href: `/organizers/${o.slug}`,
    level: "ok",
  }));
  return {
    member: "valentina",
    status: "ok",
    summary: leads.length
      ? `${n(leads.length, "Veranstalter lohnt", "Veranstalter lohnen")} sich anzusprechen (viele Events, noch kein Konto). Insgesamt ${noOwner.length} ohne Konto.`
      : `Keine neuen Kandidaten. ${noOwner.length} Veranstalter ohne Konto.`,
    items,
    stats: { ohneKonto: noOwner.length, kandidaten: leads.length },
  };
}

/** Jasmina, Community & Abos: Nutzer, Abos, Folgen, beliebte Events */
async function jasmina(sb: Sb): Promise<Round> {
  const now = new Date();
  const week = new Date(now.getTime() - 7 * D).toISOString();
  const head = { count: "exact" as const, head: true };
  const [users, usersNew, subs, subsNew, { data: pushFollows }, { data: follows }, { data: top }] = await Promise.all([
    sb.from("profiles").select("id", head),
    sb.from("profiles").select("id", head).gte("created_at", week),
    sb.from("push_subscriptions").select("endpoint", head),
    sb.from("push_subscriptions").select("endpoint", head).gte("created_at", week),
    sb.from("push_subscriptions").select("follows"),
    sb.from("follows").select("target"),
    sb.from("events").select("id,title_de,starts_at,saves_count,going_count,going_base").eq("status", "published").gte("ends_at", now.toISOString())
      .order("saves_count", { ascending: false }).limit(40),
  ]);
  if (users.error) throw users.error;
  // Folgen: angemeldete Nutzer plus Geräte mit Benachrichtigungen (ohne Login)
  const tally = new Map<string, number>();
  for (const r of follows ?? []) tally.set(r.target, (tally.get(r.target) ?? 0) + 1);
  for (const r of pushFollows ?? []) for (const t of r.follows ?? []) tally.set(t, (tally.get(t) ?? 0) + 1);
  const topFollows = [...tally.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const popular = (top ?? [])
    .map((e) => ({ ...e, score: (e.saves_count ?? 0) + (e.going_count ?? 0) }))
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);

  // Namen statt Kürzel anzeigen
  const slugs = (p: string) => topFollows.filter(([t]) => t.startsWith(p)).map(([t]) => t.slice(p.length));
  const [{ data: djs }, { data: orgs }] = await Promise.all([
    sb.from("artists").select("slug,name").in("slug", slugs("dj:")),
    sb.from("organizers").select("slug,name").in("slug", slugs("org:")),
  ]);
  const names = new Map<string, string>([
    ...(djs ?? []).map((a): [string, string] => ["dj:" + a.slug, a.name]),
    ...(orgs ?? []).map((o): [string, string] => ["org:" + o.slug, o.name]),
  ]);
  const items: Item[] = [
    ...topFollows.map(([t, c]) => ({
      text: `${names.get(t) ?? t.slice(t.indexOf(":") + 1)} (${t.startsWith("dj:") ? "DJ" : "Veranstalter"}): ${n(c, "Follower", "Follower")}`,
      href: t.startsWith("dj:") ? `/artists/${t.slice(3)}` : `/organizers/${t.slice(4)}`,
      level: "ok" as Level,
    })),
    ...popular.map((e) => ({ text: `Beliebt: «${e.title_de}» (${dateShort(e.starts_at, "de")}): ${e.saves_count ?? 0}× gemerkt, ${e.going_count ?? 0}× «gehe hin»`, href: `/events/${e.id}`, level: "ok" as Level })),
  ];
  const s = { nutzer: users.count ?? 0, neueNutzer: usersNew.count ?? 0, abos: subs.count ?? 0, neueAbos: subsNew.count ?? 0 };
  return {
    member: "jasmina",
    status: "ok",
    summary: `${n(s.nutzer, "Konto", "Konten")} (+${s.neueNutzer} diese Woche), ${n(s.abos, "Gerät", "Geräte")} mit Benachrichtigungen (+${s.neueAbos}).${items.length ? "" : " Noch keine Follower oder gemerkten Events."}`,
    items,
    stats: s,
  };
}

/** Svetlana, Technik & Support: laufen die Agenten, ist alles eingerichtet? */
async function svetlana(sb: Sb): Promise<Round> {
  const now = new Date();
  const latest = (col: "created_at" | "checked_at" | "signals_checked_at", realOnly = false) => {
    let q = sb.from("events").select(col).not(col, "is", null);
    if (realOnly) q = q.like("id", "real-%");
    return q.order(col, { ascending: false }).limit(1).maybeSingle();
  };
  const [newest, checked, signals, { data: week }] = await Promise.all([
    latest("created_at", true),
    latest("checked_at"),
    latest("signals_checked_at"),
    sb.from("events").select("category").eq("status", "published").eq("cancelled", false).gte("ends_at", now.toISOString()).lte("starts_at", new Date(now.getTime() + 7 * D).toISOString()),
  ]);
  const val = (r: { data: unknown }, col: string) => ((r.data as Record<string, string> | null)?.[col] ?? null);
  const lastNew = val(newest, "created_at"), lastCheck = val(checked, "checked_at"), lastSignals = val(signals, "signals_checked_at");
  const items: Item[] = [];
  const hNew = ago(lastNew), hCheck = ago(lastCheck), hSig = ago(lastSignals);
  items.push({
    text: `Such-Agenten: letztes neues Event ${hrs(hNew)} eingetragen`,
    level: hNew > 4 * 24 ? "alert" : hNew > 2 * 24 ? "warn" : "ok",
  });
  items.push({ text: `Tages-Check: zuletzt ${hrs(hCheck)}`, level: hCheck > 30 ? "warn" : "ok" });
  items.push({ text: `Tickets & Marketing: zuletzt ${hrs(hSig)}`, level: hSig > 5 * 24 ? "warn" : "ok" });

  const cats: Record<string, string> = { party: "Party", run: "Running", shop: "Neueröffnung", popup: "Pop-ups", concert: "Konzert" };
  const per = new Map<string, number>();
  for (const e of week ?? []) per.set(e.category, (per.get(e.category) ?? 0) + 1);
  const empty = Object.keys(cats).filter((c) => !per.get(c));
  for (const c of empty) items.push({ text: `Kategorie «${cats[c]}»: keine Events in den nächsten 7 Tagen`, level: "warn" });

  const pushReady = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.CRON_SECRET);
  items.push({
    text: pushReady ? "Push-Benachrichtigungen: eingerichtet" : "Push-Benachrichtigungen: Schlüssel in Vercel fehlen noch",
    level: pushReady ? "ok" : "warn",
  });

  const status = worst(items);
  return {
    member: "svetlana",
    status,
    summary: status === "ok" ? "Alles läuft." : `${items.filter((i) => i.level !== "ok").length} Punkte brauchen Aufmerksamkeit.`,
    items,
    stats: { events7Tage: week?.length ?? 0 },
  };
}

const RUNS: Record<MemberId, (sb: Sb) => Promise<Round>> = { tatjana, natascha, valentina, jasmina, svetlana };

/** Alle Runden machen und speichern. Fehler einer Mitarbeiterin stoppen die anderen nicht. */
export async function runOffice(sb: Sb, trigger: "cron" | "manual") {
  const results = await Promise.all(
    (Object.keys(RUNS) as MemberId[]).map(async (id): Promise<Round> => {
      try {
        return await RUNS[id](sb);
      } catch (e) {
        return { member: id, status: "alert", summary: "Runde fehlgeschlagen: " + (e instanceof Error ? e.message : String(e)), items: [], stats: {} };
      }
    }),
  );
  const { error } = await sb.from("office_rounds").insert(results.map((r) => ({ ...r, trigger })));
  if (error) throw error;
  // Alte Berichte aufräumen (älter als 30 Tage)
  await sb.from("office_rounds").delete().lt("ran_at", new Date(Date.now() - 30 * D).toISOString());
  return results;
}
