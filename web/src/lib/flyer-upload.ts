"use server";
import { isAdmin } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";
import { takeVisitorLimit } from "@/lib/visitor-limit";

export type UploadResult = { url?: string; error?: "nokey" | "size" | "type" | "many" | "fail" };

const MAX = 3 * 1024 * 1024;
/**
 * Ohne Login (Einreich-Formular) höchstens so viele Flyer pro Tag, für alle zusammen.
 * Schützt den öffentlichen Speicher vor Missbrauch (Sicherheits-Check 21. Dez. 2026).
 * Nicht verwendete Flyer löscht die tägliche Büro-Runde nach einigen Tagen (lib/flyer-cleanup.ts).
 */
const PUBLIC_PER_DAY = 30;
/** Davon höchstens so viele pro Person, damit nicht eine allein alle aufbraucht (Strix, 26. Dez. 2026) */
const PERSON_PER_DAY = 5;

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
  const admin = await isAdmin();
  let path: string;
  if (admin) {
    path = `admin/${new Date().toISOString().slice(0, 7)}/${crypto.randomUUID()}.${kind.ext}`;
  } else {
    const day = new Date().toISOString().slice(0, 10);
    const { data: today, error: le } = await sb.storage.from("flyers").list(`einreichungen/${day}`, { limit: PUBLIC_PER_DAY + 1 });
    if (le) return { error: "fail" };
    if ((today?.length ?? 0) >= PUBLIC_PER_DAY) return { error: "many" };
    if ((await takeVisitorLimit(sb, "flyer", PERSON_PER_DAY)) === "many") return { error: "many" };
    path = `einreichungen/${day}/${crypto.randomUUID()}.${kind.ext}`;
  }
  const { error } = await sb.storage.from("flyers").upload(path, bytes, { contentType: kind.type, cacheControl: "31536000" });
  if (error) return { error: "fail" };
  return { url: sb.storage.from("flyers").getPublicUrl(path).data.publicUrl };
}
