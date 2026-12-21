"use server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";
import { cleanInstagram as clean } from "@/lib/instagram-handle";

/** Eigenen Instagram-Namen speichern (Migration 0017_gaeste.sql) */
export async function setInstagram(v: string): Promise<{ ok: boolean; value?: string | null }> {
  const [user, db] = [await currentUser(), supabaseService()];
  if (!user || !db) return { ok: false };
  const ig = clean(v);
  if (ig === false) return { ok: false };
  const { error } = await db.from("profiles").update({ instagram: ig }).eq("id", user.id);
  revalidatePath("/freunde");
  return { ok: !error, value: ig };
}

export async function getInstagram(): Promise<string | null> {
  const [user, db] = [await currentUser(), supabaseService()];
  if (!user || !db) return null;
  const { data } = await db.from("profiles").select("instagram").eq("id", user.id).maybeSingle();
  return (data?.instagram as string | null) ?? null;
}
