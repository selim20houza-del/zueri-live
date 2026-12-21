import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, dateShort, zurichDay } from "@/lib/time";
import type { MemberId } from "./team";

/**
 * Die Runden der KI-Mitarbeiterinnen. Jede Runde liest die Datenbank, prüft feste Regeln
 * und gibt einen kurzen Bericht zurück. Gespeichert wird er in office_rounds (siehe Migration 0012).
 */
export type Level = "ok" | "warn" | "alert";
export type Item = { text: string; href?: string; level: Level };
/**
 * Aufgabe für den Korb: etwas, das du (der Gründer) machen musst. key ist fest, damit dieselbe
 * Aufgabe nicht doppelt kommt. again: nach so vielen Tagen kommt eine von dir abgehakte Aufgabe
 * zurück, falls das Problem immer noch besteht (ohne again bleibt sie abgehakt).
 */
export type Task = { key: string; title: string; detail?: string; href?: string; level: Level; again?: number };
export type Round = { member: MemberId; status: Level; summary: string; items: Item[]; stats: Record<string, number>; tasks?: Task[] };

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
  const tasks: Task[] = [];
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
    tasks.push({
      key: `sub:${s.id}`,
      title: `Einreichung prüfen: «${s.title}» von ${s.organizer_name}`,
      detail: issues.length ? issues.join(", ") : "Sieht vollständig aus, nur noch freigeben.",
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
    tasks,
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

  const tasks: Task[] = [];
  for (const e of ev) {
    if (new Date(e.ends_at) <= new Date(e.starts_at)) {
      items.push({ text: `«${e.title_de}» (${when(e)}): Ende liegt vor dem Beginn`, href: `/events/${e.id}`, level: "alert" });
      tasks.push({ key: `time:${e.id}`, title: `Zeiten korrigieren: «${e.title_de}» (${when(e)})`, detail: "Das Ende liegt vor dem Beginn.", href: `/events/${e.id}`, level: "alert" });
    }
  }
  const soon = ev.filter((e) => new Date(e.starts_at).getTime() - now.getTime() < 24 * H && ago(e.checked_at) > 30);
  for (const e of soon) {
    items.push({ text: `«${e.title_de}» (${when(e)}) beginnt bald und wurde noch nicht vom Tages-Check geprüft`, href: `/events/${e.id}`, level: "warn" });
    tasks.push({ key: `check:${e.id}`, title: `Kurz prüfen, ob «${e.title_de}» stattfindet (${when(e)})`, detail: "Beginnt in weniger als 24 Stunden, der Tages-Check hat es noch nicht angeschaut.", href: `/events/${e.id}`, level: "warn" });
  }
  const noLineup = ev.filter((e) => (e.category === "party" || e.category === "concert") && !e.event_artists?.length);
  for (const e of noLineup.slice(0, 8)) items.push({ text: `«${e.title_de}» (${when(e)}): kein Line-up`, href: `/events/${e.id}`, level: "warn" });
  if (noLineup.length > 8) items.push({ text: `… und ${noLineup.length - 8} weitere ohne Line-up`, level: "warn" });
  for (const e of noLineup) tasks.push({ key: `lineup:${e.id}`, title: `Line-up nachtragen: «${e.title_de}» (${when(e)})`, href: `/events/${e.id}`, level: "warn" });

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
    summary: `${n(ev.length, "Event", "Events")} in den nächsten 14 Tagen geprüft. ${status === "ok" ? "Nichts Dringendes." : `${n(items.filter((i) => i.level !== "ok").length, "Punkt", "Punkte")} zu erledigen.`}`,
    items,
    stats: { events: ev.length, ohneLineup: noLineup.length, ohneFlyer: noFlyer },
    tasks,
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
    tasks: leads.map((o) => ({
      key: `lead:${o.slug}`,
      title: `${o.name} als Partner anfragen`,
      detail: `${n(o.upcoming, "Event", "Events")} in 30 Tagen, noch kein Konto.${o.instagram ? ` Instagram: ${o.instagram}` : o.website ? ` Webseite: ${o.website}` : ""}`,
      href: `/organizers/${o.slug}`,
      level: "ok" as Level,
    })),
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

  const cats: Record<string, string> = { party: "Party", run: "Community Activities", shop: "Neueröffnung", popup: "Pop-ups", concert: "Konzert" };
  const per = new Map<string, number>();
  for (const e of week ?? []) per.set(e.category, (per.get(e.category) ?? 0) + 1);
  const empty = Object.keys(cats).filter((c) => !per.get(c));
  for (const c of empty) items.push({ text: `Kategorie «${cats[c]}»: keine Events in den nächsten 7 Tagen`, level: "warn" });

  const pushReady = Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.CRON_SECRET);
  items.push({
    text: pushReady ? "Push-Benachrichtigungen: eingerichtet" : "Push-Benachrichtigungen: Schlüssel in Vercel fehlen noch",
    level: pushReady ? "ok" : "warn",
  });

  const tasks: Task[] = [];
  if (hNew > 2 * 24)
    tasks.push({ key: "agents-stale", title: "Such-Agenten im claude.ai-Projekt nachschauen", detail: `Letztes neues Event ${hrs(hNew)}. Laufen die geplanten Aufgaben noch?`, level: hNew > 4 * 24 ? "alert" : "warn", again: 1 });
  if (hCheck > 30)
    tasks.push({ key: "daily-check-stale", title: "Tages-Check nachschauen", detail: `Zuletzt ${hrs(hCheck)} gelaufen.`, level: "warn", again: 1 });
  for (const c of empty)
    tasks.push({ key: `cat-empty:${c}`, title: `Events für «${cats[c]}» suchen`, detail: "In den nächsten 7 Tagen gibt es keine.", level: "warn", again: 3 });
  if (!pushReady)
    tasks.push({ key: "push-setup", title: "Push-Schlüssel in Vercel eintragen", detail: "NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY und CRON_SECRET, danach neu bereitstellen.", level: "warn", again: 1 });

  const status = worst(items);
  return {
    member: "svetlana",
    status,
    summary: status === "ok" ? "Alles läuft." : `${n(items.filter((i) => i.level !== "ok").length, "Punkt braucht", "Punkte brauchen")} Aufmerksamkeit.`,
    items,
    stats: { events7Tage: week?.length ?? 0 },
    tasks,
  };
}

/* ---------- Marketing & Viral: gemeinsame Daten ---------- */

type MkEvent = {
  id: string;
  title_de: string;
  category: string;
  starts_at: string;
  is_free: boolean;
  desc_de: string;
  genres: string[] | null;
  flyer_url: string | null;
  crowd: number | null;
  buzz: number | null;
  ticket_status: string | null;
  saves_count: number | null;
  going_count: number | null;
  cancelled: boolean | null;
  organizer_slug: string;
  organizers: { name: string; pull: number | null; instagram: string | null } | null;
  venues: { name: string } | null;
};

const TICKET_SCORE: Record<string, number> = { selling_fast: 4, few_left: 7, sold_out: 9 };
const CAT_DE: Record<string, string> = { party: "Party", run: "Community", shop: "Eröffnung", popup: "Pop-up", concert: "Konzert" };

/** Kommende Events mit allem, was Marketing und Viral brauchen (ohne abgesagte) */
async function marketingEvents(sb: Sb, days: number): Promise<MkEvent[]> {
  const now = new Date();
  const { data, error } = await sb
    .from("events")
    .select("id,title_de,category,starts_at,is_free,desc_de,genres,flyer_url,crowd,buzz,ticket_status,saves_count,going_count,cancelled,organizer_slug,organizers(name,pull,instagram),venues(name)")
    .eq("status", "published")
    .gte("ends_at", now.toISOString())
    .lte("starts_at", new Date(now.getTime() + days * D).toISOString())
    .order("starts_at");
  if (error) throw error;
  return ((data ?? []) as unknown as MkEvent[]).filter((e) => !e.cancelled);
}

/** Wie gut eignet sich ein Event für einen Post? Andrang/Zugkraft, Hype, Ticketverkauf, Interesse in der App */
function postScore(e: MkEvent) {
  const crowd = e.crowd ?? e.organizers?.pull ?? 2;
  const app = (e.saves_count ?? 0) + (e.going_count ?? 0);
  return Math.min(crowd, 4) * 10 + (e.buzz ?? 0) * 3 + (TICKET_SCORE[e.ticket_status ?? ""] ?? 0) + Math.min(app, 10) + (e.flyer_url ? 3 : 0);
}

const igHandle = (ig: string | null | undefined) => {
  if (!ig) return null;
  const h = ig.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "").replace(/^@/, "");
  return h ? "@" + h : null;
};

/** Mila, Marketing & Social Media: Wochen-Post, Flyer für Posts, Co-Posts, Wachstum */
async function mila(sb: Sb): Promise<Round> {
  const now = new Date();
  const today = zurichDay(now);
  const week = new Date(now.getTime() - 7 * D).toISOString();
  const twoWeeks = new Date(now.getTime() - 14 * D).toISOString();
  const head = { count: "exact" as const, head: true };
  const [ev, usersNew, usersPrev] = await Promise.all([
    marketingEvents(sb, 8),
    sb.from("profiles").select("id", head).gte("created_at", week),
    sb.from("profiles").select("id", head).gte("created_at", twoWeeks).lt("created_at", week),
  ]);
  const items: Item[] = [];
  const tasks: Task[] = [];

  // Nächstes Wochenende: Freitag bis Sonntag (ist heute Sa/So, das laufende)
  const wd = new Date(today + "T12:00:00Z").getUTCDay(); // 0 So … 6 Sa
  const fri = wd === 6 ? addDays(today, -1) : wd === 0 ? addDays(today, -2) : addDays(today, 5 - wd);
  const sun = addDays(fri, 2);
  const weekend = ev
    .filter((e) => {
      const d = zurichDay(new Date(e.starts_at));
      return d >= fri && d <= sun && d >= today;
    })
    .sort((a, b) => postScore(b) - postScore(a));
  const top = weekend.slice(0, 5);
  if (top.length) {
    const list = top.map((e, i) => `${i + 1}. ${e.title_de} (${dateShort(e.starts_at, "de")}${e.venues?.name ? ", " + e.venues.name : ""})`);
    items.push({ text: `Top ${top.length} fürs Wochenende: ${top.map((e) => `«${e.title_de}»`).join(", ")}`, level: "ok" });
    // Ab Mittwoch wird der Wochen-Post dringend, damit er Donnerstag online ist
    tasks.push({
      key: `weekend:${fri}`,
      title: `Instagram-Post «Top ${top.length} am Wochenende» (${dateShort(fri + "T12:00:00Z", "de")}) machen`,
      detail: `Vorschlag nach Andrang, Hype, Ticketverkauf und Interesse in der App: ${list.join(" · ")}. Am besten als Karussell mit den Flyern, Donnerstag posten.`,
      level: wd >= 3 && wd <= 5 ? "warn" : "ok",
    });
  } else {
    items.push({ text: "Fürs nächste Wochenende sind noch keine Events eingetragen, also auch kein Wochen-Post.", level: "warn" });
  }

  // Starke Events ohne Flyer: schlecht zu posten
  const strong = [...ev].sort((a, b) => postScore(b) - postScore(a)).slice(0, 10);
  const noFlyer = strong.filter((e) => !e.flyer_url);
  for (const e of noFlyer.slice(0, 5)) {
    items.push({ text: `«${e.title_de}» (${dateShort(e.starts_at, "de")}) gehört zu den Top-Events, hat aber keinen Flyer: so schlecht zu posten`, href: `/events/${e.id}`, level: "warn" });
  }
  if (noFlyer.length) {
    tasks.push({
      key: `flyers:${fri}`,
      title: `Flyer für ${n(noFlyer.length, "Top-Event", "Top-Events")} besorgen`,
      detail: `Ohne Bild läuft ein Post kaum: ${noFlyer.slice(0, 5).map((e) => `«${e.title_de}»`).join(", ")}. Offizielle Flyer beim Veranstalter holen oder im Admin hochladen.`,
      level: "ok",
    });
  }

  // Co-Posts: Labels mit Instagram, die diese Woche Top-Events haben
  const partners = new Map<string, { name: string; ig: string; titles: string[] }>();
  for (const e of strong) {
    const ig = igHandle(e.organizers?.instagram);
    if (!ig) continue;
    const p = partners.get(e.organizer_slug) ?? { name: e.organizers!.name, ig, titles: [] };
    p.titles.push(e.title_de);
    partners.set(e.organizer_slug, p);
  }
  for (const [slug, p] of [...partners].slice(0, 4)) {
    items.push({ text: `Co-Post: ${p.name} (${p.ig}) markieren und fragen, ob sie die Story teilen («${p.titles[0]}»)`, href: `/organizers/${slug}`, level: "ok" });
  }

  // Wachstum: neue Konten diese Woche gegenüber der Vorwoche
  const nu = usersNew.count ?? 0, prev = usersPrev.count ?? 0;
  items.push({
    text: `Neue Konten: ${nu} diese Woche, ${prev} in der Woche davor${nu < prev ? ". Weniger als letzte Woche: Zeit für einen Post oder Story mit Link." : "."}`,
    level: nu === 0 || nu < prev ? "warn" : "ok",
  });
  if (nu === 0)
    tasks.push({ key: "growth-zero", title: "Werbung machen: diese Woche keine neuen Konten", detail: "Link zur App in die Instagram-Bio, eine Story mit dem Wochen-Post oder in Gruppenchats teilen.", level: "warn", again: 7 });

  const status = worst(items);
  return {
    member: "mila",
    status,
    summary: top.length
      ? `Wochen-Post fürs Wochenende ab ${dateShort(fri + "T12:00:00Z", "de")} steht bereit (${n(top.length, "Event", "Events")}).${noFlyer.length ? ` ${n(noFlyer.length, "Top-Event braucht", "Top-Events brauchen")} noch einen Flyer.` : ""}`
      : "Noch keine Events fürs Wochenende. Kein Wochen-Post möglich.",
    items,
    stats: { events8Tage: ev.length, wochenende: weekend.length, ohneFlyer: noFlyer.length, neueKonten: nu },
    tasks,
  };
}

const HYPE_WORDS = /gratis|free|giveaway|verlos|drop|launch|limit|first \d+|erste[n]? \d+|goodie|kostenlos/i;

/** Zora, Viral & Trends: Events mit Viral-Potenzial und Aufhänger, angesagte Musikrichtungen */
async function zora(sb: Sb): Promise<Round> {
  const ev = await marketingEvents(sb, 10);
  const scored = ev
    .map((e) => {
      const reasons: string[] = [];
      let score = 0;
      let hook = "";
      const app = (e.saves_count ?? 0) + (e.going_count ?? 0);
      if (e.ticket_status === "sold_out") { score += 5; reasons.push("ausverkauft"); hook ||= "Ausverkauft. Wer noch rein will: Abendkasse oder Warteliste?"; }
      else if (e.ticket_status === "few_left") { score += 4; reasons.push("nur noch wenige Tickets"); hook ||= "Letzte Tickets: in ein paar Stunden ist es zu spät."; }
      else if (e.ticket_status === "selling_fast") { score += 2; reasons.push("Tickets gehen schnell weg"); hook ||= "Early Bird ist weg, die nächste Stufe geht gerade."; }
      if (e.is_free && (e.crowd ?? 0) >= 3) { score += 4; reasons.push("gratis und trotzdem voll"); hook ||= "Gratis-Eintritt und trotzdem einer der vollsten Abende der Woche."; }
      if ((e.organizers?.pull ?? 0) >= 5) { score += 3; reasons.push("Kult-Label"); hook ||= `${e.organizers!.name}: der Abend, über den am Montag alle reden.`; }
      if ((e.buzz ?? 0) >= 4) { score += 3; reasons.push("riesiger Hype"); hook ||= "Überall in der Timeline: lohnt sich der Hype?"; }
      else if ((e.buzz ?? 0) === 3) { score += 1; reasons.push("stark beworben"); }
      if ((e.category === "shop" || e.category === "popup") && HYPE_WORDS.test(`${e.title_de} ${e.desc_de}`)) {
        score += 3; reasons.push("Aktion zur Eröffnung"); hook ||= "Gratis-Aktion zur Eröffnung: wer früh kommt, gewinnt.";
      }
      if (app >= 3) { score += Math.min(4, Math.floor(app / 3)); reasons.push(`${app}× gemerkt oder «gehe hin»`); hook ||= "Das meistgemerkte Event der Woche in der App."; }
      if ((e.crowd ?? 0) >= 4) { score += 1; reasons.push("sehr voll erwartet"); }
      return { e, score, reasons, hook };
    })
    .filter((x) => x.score >= 3)
    .sort((a, b) => b.score - a.score);

  const items: Item[] = [];
  const tasks: Task[] = [];
  for (const { e, reasons, hook } of scored.slice(0, 6)) {
    items.push({
      text: `«${e.title_de}» (${dateShort(e.starts_at, "de")}): ${reasons.join(", ")}. Aufhänger: «${hook}»`,
      href: `/events/${e.id}`,
      level: "ok",
    });
  }
  // Die zwei besten bekommen eine Aufgabe: Reel oder Story machen
  for (const { e, reasons, hook } of scored.slice(0, 2)) {
    const daysLeft = (new Date(e.starts_at).getTime() - Date.now()) / D;
    tasks.push({
      key: `viral:${e.id}`,
      title: `Reel oder Story zu «${e.title_de}» (${dateShort(e.starts_at, "de")}) machen`,
      detail: `Warum: ${reasons.join(", ")}. Aufhänger: «${hook}» Flyer oder kurzes Video vom Ort, Link zur App, Veranstalter markieren.`,
      href: `/events/${e.id}`,
      level: daysLeft < 3 ? "warn" : "ok",
    });
  }

  // Trends: welche Musikrichtungen und Kategorien gerade am meisten Events haben
  const genres = new Map<string, number>();
  for (const e of ev) for (const g of e.genres ?? []) genres.set(g, (genres.get(g) ?? 0) + 1);
  const topGenres = [...genres].sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (topGenres.length) items.push({ text: `Angesagt in den nächsten 10 Tagen: ${topGenres.map(([g, c]) => `${g} (${c})`).join(", ")}`, level: "ok" });
  const cats = new Map<string, number>();
  for (const e of ev) cats.set(e.category, (cats.get(e.category) ?? 0) + 1);
  const topCat = [...cats].sort((a, b) => b[1] - a[1])[0];
  if (topCat) items.push({ text: `Meiste Events: ${CAT_DE[topCat[0]] ?? topCat[0]} (${topCat[1]})`, level: "ok" });

  return {
    member: "zora",
    status: "ok",
    summary: scored.length
      ? `${n(scored.length, "Event hat", "Events haben")} Viral-Potenzial. Top: «${scored[0].e.title_de}».`
      : `Gerade nichts mit Viral-Potenzial (${n(ev.length, "Event", "Events")} in 10 Tagen angeschaut). Ticketverkauf und Hype trägt der Agent «Tickets & Marketing» ein.`,
    items,
    stats: { events10Tage: ev.length, viral: scored.length },
    tasks,
  };
}

const RUNS: Record<MemberId, (sb: Sb) => Promise<Round>> = { tatjana, natascha, valentina, jasmina, svetlana, mila, zora };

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
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { error } = await sb.from("office_rounds").insert(results.map(({ tasks, ...r }) => ({ ...r, trigger })));
  if (error) throw error;
  await syncTasks(sb, results);
  // Alte Berichte und alte erledigte Aufgaben aufräumen (älter als 30 Tage)
  const old = new Date(Date.now() - 30 * D).toISOString();
  await sb.from("office_rounds").delete().lt("ran_at", old);
  await sb.from("office_tasks").delete().lt("done_at", old);
  return results;
}

type TaskRow = { id: number; key: string; member: string; done_at: string | null; done_by: string | null };

/**
 * Korb abgleichen: neue Aufgaben hineinlegen, offene aktualisieren, gelöste von selbst abhaken.
 * Von dir abgehakte Aufgaben bleiben abgehakt, ausser die Aufgabe hat «again» und das Problem
 * besteht nach so vielen Tagen immer noch. Mitarbeiterinnen mit fehlgeschlagener Runde (tasks
 * fehlt) werden übersprungen, damit ihre Aufgaben nicht fälschlich abgehakt werden.
 */
export async function syncTasks(sb: Sb, results: Round[]) {
  const done = results.filter((r) => r.tasks);
  if (!done.length) return;
  const { data, error } = await sb.from("office_tasks").select("id,key,member,done_at,done_by").in("member", done.map((r) => r.member));
  if (error) throw error;
  const rows = new Map((data as TaskRow[] | null ?? []).map((r) => [r.key, r]));
  const now = new Date().toISOString();
  const upserts: Record<string, unknown>[] = [];
  const current = new Set<string>();

  for (const r of done) {
    for (const t of r.tasks!) {
      const key = `${r.member}:${t.key}`;
      if (current.has(key)) continue;
      current.add(key);
      const row = rows.get(key);
      const base = { key, member: r.member, title: t.title, detail: t.detail ?? null, href: t.href ?? null, level: t.level, seen_at: now };
      if (!row || row.done_at === null || row.done_by === "auto") {
        // neu, noch offen, oder war von selbst erledigt und ist wieder da: (wieder) in den Korb
        upserts.push(row && row.done_at === null ? base : { ...base, created_at: now, done_at: null, done_by: null });
      } else if (t.again && Date.now() - new Date(row.done_at).getTime() > t.again * D) {
        upserts.push({ ...base, created_at: now, done_at: null, done_by: null });
      }
    }
  }
  if (upserts.length) {
    const { error: e } = await sb.from("office_tasks").upsert(upserts, { onConflict: "key" });
    if (e) throw e;
  }
  // Offene Aufgaben, die keine Mitarbeiterin mehr meldet: Problem gelöst, von selbst abhaken
  // Von Hand in den Korb gelegte Aufgaben (Schlüssel mit «:manual:») bleiben offen, bis du sie abhakst
  const solved = [...rows.values()].filter((r) => r.done_at === null && !current.has(r.key) && !r.key.includes(":manual:")).map((r) => r.id);
  if (solved.length) await sb.from("office_tasks").update({ done_at: now, done_by: "auto" }).in("id", solved);
}
