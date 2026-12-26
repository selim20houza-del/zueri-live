"use server";
import { revalidatePath, updateTag } from "next/cache";
import { cleanInstagram } from "@/lib/instagram-handle";
import { currentUser, supabaseServer } from "@/lib/supabase/server";
import { GENRES } from "@/lib/types";

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

export type ReqState = { ok: boolean; error?: "demo" | "login" | "missing" | "email" | "pending" | "db" } | null;

/** Veranstalter-Konto beantragen. Ein Admin prüft und verknüpft es mit dem Veranstalter. */
export async function requestOrganizerAccount(_prev: ReqState, f: FormData): Promise<ReqState> {
  const sb = await supabaseServer();
  if (!sb) return { ok: false, error: "demo" };
  const user = await currentUser();
  if (!user) return { ok: false, error: "login" };
  const kind = str(f, "kind") === "artist" ? "artist" : "organizer";
  const row = {
    org_name: str(f, "org_name", 120),
    contact_name: str(f, "contact_name", 120),
    contact_email: str(f, "contact_email", 200),
    proof: str(f, "proof", 300),
    message: str(f, "message", 1000),
  };
  if (!row.org_name || !row.contact_name || !row.contact_email || !row.proof) return { ok: false, error: "missing" };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.contact_email)) return { ok: false, error: "email" };
  let { error } = await sb.from("organizer_accounts").insert({ ...row, kind });
  // Migration 0024 noch nicht eingespielt (Spalte «kind» fehlt): Clubs gehen trotzdem
  if (error?.code === "PGRST204" && kind === "organizer") ({ error } = await sb.from("organizer_accounts").insert(row));
  if (error) return { ok: false, error: error.code === "23505" ? "pending" : "db" };
  revalidatePath("/veranstalter");
  return { ok: true };
}

/** Flyer eines eigenen Events ändern (leer = entfernen). Die Datenbank prüft, ob das Event dem Veranstalter gehört. */
export async function organizerSetFlyer(f: FormData) {
  const sb = await supabaseServer();
  if (!sb) return;
  const url = str(f, "flyer_url");
  if (url && !/^https:\/\//.test(url)) throw new Error("Flyer-Link muss mit https:// beginnen");
  const { error } = await sb.rpc("organizer_set_flyer", { p_event: str(f, "id", 100), p_url: url });
  if (error) throw new Error("Speichern nicht erlaubt");
  revalidatePath("/veranstalter");
  updateTag("events");
}

/** Profiltext und Links des eigenen Veranstalters ändern */
export async function organizerUpdateProfile(f: FormData) {
  const sb = await supabaseServer();
  if (!sb) return;
  const ig = cleanInstagram(str(f, "instagram", 120));
  if (ig === false) throw new Error("Instagram-Name ungültig");
  const { error } = await sb.rpc("organizer_update_profile", {
    p_slug: str(f, "slug", 100),
    p_about_de: str(f, "about_de", 1000),
    p_about_en: str(f, "about_en", 1000),
    p_website: str(f, "website", 300),
    p_instagram: ig ?? "",
  });
  if (error) throw new Error("Speichern nicht erlaubt");
  revalidatePath("/veranstalter");
  updateTag("events");
}

/** DJ / Artist ändert das eigene Profil (Migration 0024). Die Datenbank prüft, ob es das eigene ist. */
export async function artistUpdateProfile(f: FormData) {
  const sb = await supabaseServer();
  if (!sb) return;
  const ig = cleanInstagram(str(f, "instagram", 120));
  if (ig === false) throw new Error("Instagram-Name ungültig");
  const { error } = await sb.rpc("artist_update_profile", {
    p_slug: str(f, "slug", 100),
    p_bio_de: str(f, "bio_de", 1000),
    p_bio_en: str(f, "bio_en", 1000),
    p_genres: f.getAll("genres").map(String).filter((g) => GENRES.includes(g)).slice(0, 8),
    p_origin: str(f, "origin", 60),
    p_instagram: ig ?? "",
    p_soundcloud: str(f, "soundcloud", 300),
    p_spotify: str(f, "spotify", 300),
  });
  if (error) throw new Error(/bad url/.test(error.message) ? "Links: SoundCloud- bzw. Spotify-Link mit https:// angeben" : "Speichern nicht erlaubt");
  revalidatePath("/veranstalter");
  updateTag("events");
}
