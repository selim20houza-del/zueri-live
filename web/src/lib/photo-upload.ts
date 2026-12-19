"use server";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";
import { sniff } from "@/lib/image-sniff";

export type PhotoResult = { ok?: boolean; error?: "nokey" | "size" | "type" | "fail" | "login" | "time" | "many" };

const MAX = 3 * 1024 * 1024;
/** Fotos hochladen geht ab Beginn bis 7 Tage nach dem Ende des Events */
const AFTER = 7 * 86400000;
const PER_EVENT = 10;

/**
 * Gäste-Foto zu einem Event hochladen (Migration 0017). Das Foto wartet, bis ein Admin es freigibt.
 * Läuft auf dem Server mit dem geheimen Schlüssel, nachdem Login, Zeitraum, Anzahl und Bildtyp geprüft sind.
 */
export async function uploadGuestPhoto(fd: FormData): Promise<PhotoResult> {
  const user = await currentUser();
  if (!user) return { error: "login" };
  const eventId = String(fd.get("event_id") ?? "").slice(0, 100);
  const name = String(fd.get("name") ?? "").trim().slice(0, 40) || null;
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: "type" };
  if (file.size > MAX) return { error: "size" };
  const sb = supabaseService();
  const pub = await supabaseServer();
  if (!sb || !pub) return { error: "nokey" };

  const { data: ev } = await pub.from("events").select("id, starts_at, ends_at").eq("id", eventId).eq("status", "published").maybeSingle();
  const now = Date.now();
  if (!ev || new Date(ev.starts_at).getTime() > now || new Date(ev.ends_at).getTime() + AFTER < now) return { error: "time" };

  const { count } = await sb.from("event_photos").select("id", { count: "exact", head: true }).eq("event_id", eventId).eq("user_id", user.id);
  if ((count ?? 0) >= PER_EVENT) return { error: "many" };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return { error: "type" };
  const safeEvent = eventId.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 80) || "event";
  const path = `${safeEvent}/${crypto.randomUUID()}.${kind.ext}`;
  const up = await sb.storage.from("guest-photos").upload(path, bytes, { contentType: kind.type, cacheControl: "31536000" });
  if (up.error) return { error: "fail" };
  const { error } = await sb.from("event_photos").insert({ event_id: eventId, user_id: user.id, path, name });
  if (error) {
    await sb.storage.from("guest-photos").remove([path]);
    return { error: "fail" };
  }
  return { ok: true };
}

/** Eigenes Foto löschen (oder als Admin irgendeins): Eintrag und Datei */
export async function deleteGuestPhoto(id: string): Promise<boolean> {
  const pub = await supabaseServer();
  const sb = supabaseService();
  if (!pub || !sb) return false;
  // Über die normale Verbindung löschen: die Regeln erlauben das nur bei eigenen Fotos oder für Admins
  const { data, error } = await pub.from("event_photos").delete().eq("id", id).select("path");
  if (error || !data?.length) return false;
  await sb.storage.from("guest-photos").remove(data.map((r: { path: string }) => r.path));
  return true;
}
