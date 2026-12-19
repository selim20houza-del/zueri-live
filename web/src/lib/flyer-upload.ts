"use server";
import { isAdmin } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

export type UploadResult = { url?: string; error?: "nokey" | "size" | "type" | "fail" };

const MAX = 3 * 1024 * 1024;

/** Bildtyp an den ersten Bytes erkennen (nicht dem Dateinamen trauen) */
function sniff(b: Uint8Array): { type: string; ext: string } | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: "image/png", ext: "png" };
  if (String.fromCharCode(...b.slice(0, 4)) === "RIFF" && String.fromCharCode(...b.slice(8, 12)) === "WEBP") return { type: "image/webp", ext: "webp" };
  return null;
}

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
