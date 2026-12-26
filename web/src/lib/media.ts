"use server";
import { revalidatePath } from "next/cache";
import { currentUser, isAdmin } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";
import { mediaKind } from "@/lib/media-kind";

/*
 * Fotos und Videos von Gästen (Idee von Mapin). Ablauf:
 * 1. startUpload prüft Login, Zeitfenster und Menge, legt einen Eintrag «pending» an und gibt einen
 *    signierten Upload-Link zurück. Die Datei geht direkt vom Handy in den Speicher «gaeste»
 *    (Videos sind zu gross für den Umweg über den Server).
 * 2. finishUpload prüft die Datei (vorhanden, Grösse, Typ an den ersten Bytes) und markiert sie als hochgeladen.
 * 3. Im Admin-Bereich wird freigegeben oder abgelehnt. Öffentlich sichtbar ist nur «approved».
 * Tabelle und Speicher: Migration 0017_gaeste.sql.
 */

const BUCKET = "gaeste";
const TYPES: Record<string, { kind: "photo" | "video"; ext: string; max: number }> = {
  "image/jpeg": { kind: "photo", ext: "jpg", max: 10 * 1024 * 1024 },
  "image/png": { kind: "photo", ext: "png", max: 10 * 1024 * 1024 },
  "image/webp": { kind: "photo", ext: "webp", max: 10 * 1024 * 1024 },
  "video/mp4": { kind: "video", ext: "mp4", max: 50 * 1024 * 1024 },
  "video/quicktime": { kind: "video", ext: "mov", max: 50 * 1024 * 1024 },
  "video/webm": { kind: "video", ext: "webm", max: 50 * 1024 * 1024 },
};
const PER_DAY = 10;
const MAX_BYTES = { photo: 10 * 1024 * 1024, video: 50 * 1024 * 1024 };

/** Hochladen geht ab Beginn des Events bis 3 Tage nach dem Ende */
const AFTER_MS = 3 * 86400000;

export type StartResult = { id?: string; path?: string; token?: string; error?: "login" | "consent" | "type" | "size" | "time" | "many" | "fail" };

export async function startUpload(eventId: string, mime: string, size: number, consent: boolean): Promise<StartResult> {
  const [user, db] = [await currentUser(), supabaseService()];
  if (!user || !db) return { error: "login" };
  // Pflicht-Haken: Rechte an der Aufnahme und Einverständnis erkennbarer Personen (Nutzungsbedingungen Abschnitt 4)
  if (consent !== true) return { error: "consent" };
  const t = TYPES[mime];
  if (!t) return { error: "type" };
  if (!(size > 0) || size > t.max) return { error: "size" };
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(eventId)) return { error: "fail" };

  const { data: ev } = await db.from("events").select("id, starts_at, ends_at, status").eq("id", eventId).maybeSingle();
  const now = Date.now();
  if (!ev || ev.status !== "published" || new Date(ev.starts_at).getTime() > now || new Date(ev.ends_at).getTime() + AFTER_MS < now) {
    return { error: "time" };
  }
  const { count } = await db.from("event_media").select("id", { count: "exact", head: true })
    .eq("user_id", user.id).gte("created_at", new Date(now - 86400000).toISOString());
  if ((count ?? 0) >= PER_DAY) return { error: "many" };

  const { data: p } = await db.from("profiles").select("name, instagram").eq("id", user.id).maybeSingle();
  const path = `${eventId}/${crypto.randomUUID()}.${t.ext}`;
  const url = db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  const { data: row, error } = await db.from("event_media").insert({
    event_id: eventId, user_id: user.id, kind: t.kind, path, url,
    credit_name: p?.name ?? null, credit_instagram: p?.instagram ?? null,
  }).select("id").single();
  if (error || !row) return { error: "fail" };
  const signed = await db.storage.from(BUCKET).createSignedUploadUrl(path);
  if (signed.error) return { error: "fail" };
  return { id: row.id, path, token: signed.data.token };
}

/** Ist die Datei wirklich da, nicht zu gross und ein Foto bzw. Video? Lädt nur die ersten Bytes. */
async function checkFile(url: string, kind: "photo" | "video"): Promise<"ok" | "bad" | "missing"> {
  try {
    const res = await fetch(url, { headers: { Range: "bytes=0-15" }, cache: "no-store", signal: AbortSignal.timeout(8000) });
    if (!res.ok || !res.body) return "missing";
    const size = Number(res.headers.get("content-range")?.split("/")[1] ?? res.headers.get("content-length"));
    const reader = res.body.getReader();
    const head: number[] = [];
    while (head.length < 12) {
      const { value, done } = await reader.read();
      if (done) break;
      head.push(...value.slice(0, 16));
    }
    await reader.cancel().catch(() => {});
    if (size > MAX_BYTES[kind]) return "bad";
    return mediaKind(Uint8Array.from(head)) === kind ? "ok" : "bad";
  } catch {
    return "missing";
  }
}

export async function finishUpload(id: string): Promise<{ ok: boolean }> {
  const [user, db] = [await currentUser(), supabaseService()];
  if (!user || !db || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false };
  const { data: m } = await db.from("event_media").select("path, kind, url")
    .eq("id", id).eq("user_id", user.id).eq("status", "pending").eq("uploaded", false).maybeSingle();
  if (!m) return { ok: false };
  const check = await checkFile(m.url, m.kind);
  if (check === "bad") {
    await db.storage.from(BUCKET).remove([m.path]);
    await db.from("event_media").update({ status: "rejected" }).eq("id", id);
  }
  if (check !== "ok") return { ok: false };
  const { error } = await db.from("event_media").update({ uploaded: true }).eq("id", id).eq("user_id", user.id);
  return { ok: !error };
}

/* ---------- Admin ---------- */

export type PendingMedia = { id: string; eventId: string; eventTitle: string; kind: "photo" | "video"; url: string; credit: string; createdAt: string };

export async function pendingMedia(): Promise<PendingMedia[]> {
  const db = supabaseService();
  if (!db || !(await isAdmin())) return [];
  const { data } = await db.from("event_media")
    .select("id, event_id, kind, url, credit_name, credit_instagram, created_at, event:events(title_de)")
    .eq("status", "pending").eq("uploaded", true).order("created_at").limit(50);
  /* eslint-disable @typescript-eslint/no-explicit-any */
  return (data ?? []).map((m: any) => ({
    id: m.id, eventId: m.event_id, eventTitle: m.event?.title_de ?? m.event_id, kind: m.kind, url: m.url,
    credit: [m.credit_name, m.credit_instagram ? "@" + m.credit_instagram : null].filter(Boolean).join(" · ") || "?",
    createdAt: m.created_at,
  }));
}

/** Freigeben oder ablehnen (abgelehnte Dateien werden gelöscht) */
export async function reviewMedia(fd: FormData) {
  const db = supabaseService();
  if (!db || !(await isAdmin())) return;
  const id = String(fd.get("id") ?? "");
  const ok = fd.get("decision") === "approve";
  const { data: m } = await db.from("event_media").select("path, event_id").eq("id", id).maybeSingle();
  if (!m) return;
  await db.from("event_media").update({ status: ok ? "approved" : "rejected" }).eq("id", id).eq("uploaded", true);
  if (!ok) await db.storage.from(BUCKET).remove([m.path]);
  revalidatePath("/admin");
}

/** Admin: freigegebenes Foto oder Video wieder entfernen */
export async function removeMedia(id: string): Promise<{ ok: boolean }> {
  const db = supabaseService();
  if (!db || !(await isAdmin()) || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false };
  const { data: m } = await db.from("event_media").select("path").eq("id", id).maybeSingle();
  if (!m) return { ok: false };
  await db.from("event_media").update({ status: "rejected" }).eq("id", id);
  await db.storage.from(BUCKET).remove([m.path]);
  return { ok: true };
}
