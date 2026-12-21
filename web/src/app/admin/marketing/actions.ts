"use server";
import { revalidatePath } from "next/cache";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { connectInstagram, disconnectInstagram } from "@/lib/instagram/autopost";
import { supabaseService } from "@/lib/supabase/service";
import { FORMATS, FREIGABEN, PLATFORMS, STATUSES } from "./plan";

function text(fd: FormData, key: string, max = 4000) {
  const v = String(fd.get(key) ?? "").trim();
  return v ? v.slice(0, max) : null;
}
function pick<T extends string>(v: FormDataEntryValue | null, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}
function url(v: string | null) {
  if (!v) return null;
  return /^https?:\/\//i.test(v) ? v : null;
}

async function db() {
  if (!(await isAdmin())) throw new Error("Nur für Admins");
  const sb = await supabaseServer();
  if (!sb) throw new Error("Keine Datenbank");
  return sb;
}

/** Neuen Post anlegen oder bestehenden ändern (mit id) */
export async function savePost(fd: FormData) {
  const sb = await db();
  const date = String(fd.get("post_date") ?? "");
  const title = text(fd, "title", 200);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !title) throw new Error("Datum und Titel fehlen");
  const time = String(fd.get("post_time") ?? "");
  const row = {
    post_date: date,
    post_time: /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : null,
    platform: pick(fd.get("platform"), PLATFORMS, "instagram"),
    format: pick(fd.get("format"), FORMATS, "reel"),
    title,
    caption: text(fd, "caption"),
    file_name: text(fd, "file_name", 300),
    file_url: url(text(fd, "file_url", 1000)),
    status: pick(fd.get("status"), STATUSES, "geplant"),
    posted_url: url(text(fd, "posted_url", 1000)),
    note: text(fd, "note", 1000),
    updated_at: new Date().toISOString(),
  };
  // Schalter und Technik-Felder fürs automatische Posten (erst ab Migration 0027 vorhanden)
  const extra: Record<string, unknown> = fd.has("auto_fields") ? { ki_label: fd.get("ki_label") === "on" } : {};
  const id = Number(fd.get("id"));
  if (id && fd.has("auto_fields")) {
    const { data: old } = await sb.from("marketing_posts").select("caption,file_url,format,ki_label,auto_publish_at").eq("id", id).maybeSingle();
    // Inhalt geändert: vorbereiteten Upload verwerfen und wieder frisch versuchen.
    // Läuft das Veröffentlichen schon, bleibt alles stehen (sonst könnte der Post doppelt kommen).
    if (old && !old.auto_publish_at) {
      Object.assign(extra, { auto_tries: 0, auto_error: null });
      if (old.caption !== row.caption || old.file_url !== row.file_url || old.format !== row.format || old.ki_label !== extra.ki_label) extra.ig_container_id = null;
    }
  }
  const full = { ...row, ...extra };
  const { error } = id ? await sb.from("marketing_posts").update(full).eq("id", id) : await sb.from("marketing_posts").insert(full);
  if (error) throw error;
  revalidatePath("/admin/marketing");
}

/** Schnell-Knopf: Status ändern (z. B. «Gepostet») */
export async function setPostStatus(fd: FormData) {
  const sb = await db();
  const id = Number(fd.get("id"));
  const status = pick(fd.get("status"), STATUSES, "geplant");
  if (!id) return;
  if (status === "gepostet") {
    const { data } = await sb.from("marketing_posts").select("freigabe").eq("id", id).maybeSingle();
    if (data && "freigabe" in data && data.freigabe !== "ok") throw new Error("Erst freigeben, dann posten");
  }
  const { error } = await sb.from("marketing_posts").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/marketing");
}

/** Freigabe: ok oder nein (optional mit Grund). Nur freigegebene Posts dürfen gepostet werden. */
export async function setFreigabe(fd: FormData) {
  const sb = await db();
  const id = Number(fd.get("id"));
  if (!id) return;
  const freigabe = pick(fd.get("freigabe"), FREIGABEN, "offen");
  const row: Record<string, unknown> = {
    freigabe,
    freigabe_at: freigabe === "offen" ? null : new Date().toISOString(),
    freigabe_note: text(fd, "freigabe_note", 500),
    updated_at: new Date().toISOString(),
  };
  // Abgelehnt = wird nicht gepostet
  if (freigabe === "nein") row.status = "ausgelassen";
  const { error } = await sb.from("marketing_posts").update(row).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/marketing");
}

export async function deletePost(fd: FormData) {
  const sb = await db();
  const id = Number(fd.get("id"));
  if (!id) return;
  const { error } = await sb.from("marketing_posts").delete().eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/marketing");
}

/** Instagram verbinden: Schlüssel aus dem Meta-Dashboard prüfen und verschlüsselt speichern */
export async function connectIg(_prev: string | null, fd: FormData): Promise<string | null> {
  await db();
  const sb = supabaseService();
  if (!sb) return "Der Server-Schlüssel fehlt in Vercel (SUPABASE_SECRET_KEY).";
  const token = String(fd.get("token") ?? "").trim();
  if (token.length < 20 || /\s/.test(token)) return "Das sieht nicht nach einem Schlüssel aus.";
  try {
    await connectInstagram(sb, token);
  } catch (e) {
    return e instanceof Error ? e.message : "Verbinden hat nicht geklappt.";
  }
  revalidatePath("/admin/marketing");
  return null;
}

export async function disconnectIg() {
  await db();
  const sb = supabaseService();
  if (!sb) throw new Error("Nicht eingerichtet");
  await disconnectInstagram(sb);
  revalidatePath("/admin/marketing");
}

/** Nach drei Fehlversuchen: nochmals von vorne probieren */
export async function retryAuto(fd: FormData) {
  const sb = await db();
  const id = Number(fd.get("id"));
  if (!id) return;
  const { error } = await sb.from("marketing_posts").update({ auto_tries: 0, auto_error: null, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/marketing");
}
