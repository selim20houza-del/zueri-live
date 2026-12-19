"use server";
import { isAdmin } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";
import { sniff } from "@/lib/image-sniff";

export type UploadResult = { url?: string; error?: "nokey" | "size" | "type" | "fail" };

const MAX = 3 * 1024 * 1024;

/**
 * Flyer hochladen (Admin-Bereich und Einreich-Formular). Gibt den öffentlichen Link zurück,
 * der dann wie bisher im Feld flyer_url gespeichert wird.
 */
export async function uploadFlyer(fd: FormData): Promise<UploadResult> {
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: "type" };
  if (file.size > MAX) return { error: "size" };
  const sb = supabaseService();
  if (!sb) return { error: "nokey" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (!kind) return { error: "type" };
  const folder = (await isAdmin()) ? "admin" : "einreichungen";
  const path = `${folder}/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${kind.ext}`;
  const { error } = await sb.storage.from("flyers").upload(path, bytes, { contentType: kind.type, cacheControl: "31536000" });
  if (error) return { error: "fail" };
  return { url: sb.storage.from("flyers").getPublicUrl(path).data.publicUrl };
}
