"use server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

/*
 * Leuten folgen (Migration 0026). Läuft wie Freunde und Crews nur über den Server
 * mit dem geheimen Schlüssel; die Tabelle user_follows ist über die öffentliche API gesperrt.
 * Folgen sich zwei gegenseitig, sind sie Freunde (friendships) und sehen ihre Zusagen.
 */

export type UserCard = { id: string; name: string; username: string | null; instagram?: string | null; iFollow: boolean; followsMe: boolean };
export type UserPage = UserCard & { followers: number; following: number; self: boolean; friends: boolean; going: string[] };
export type FollowLists = { followers: UserCard[]; following: UserCard[] };

type Db = NonNullable<ReturnType<typeof supabaseService>>;
type Row = { id: string; name: string | null; username: string | null; instagram?: string | null };

const MAX_FOLLOWS = 1000;
const USERNAME = /^[a-z0-9][a-z0-9._]{2,19}$/;
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
/** Gross/klein egal, @ am Anfang weg */
const cleanUsername = (s: unknown) => String(s ?? "").trim().replace(/^@/, "").toLowerCase();

async function ctx() {
  const [user, db] = [await currentUser(), supabaseService()];
  return user && db ? { uid: user.id, db } : null;
}

/** Profile laden; die Spalte instagram (0017) kann fehlen, dann ohne */
async function rows(db: Db, ids: string[]): Promise<Row[]> {
  if (!ids.length) return [];
  const r = await db.from("profiles").select("id, name, username, instagram").in("id", ids);
  if (!r.error) return (r.data ?? []) as Row[];
  const { data } = await db.from("profiles").select("id, name, username").in("id", ids);
  return (data ?? []) as Row[];
}

async function relation(db: Db, uid: string, ids: string[]) {
  if (!ids.length) return { iFollow: new Set<string>(), followsMe: new Set<string>() };
  const [{ data: a }, { data: b }] = await Promise.all([
    db.from("user_follows").select("followee_id").eq("follower_id", uid).in("followee_id", ids),
    db.from("user_follows").select("follower_id").eq("followee_id", uid).in("follower_id", ids),
  ]);
  return {
    iFollow: new Set((a ?? []).map((r: { followee_id: string }) => r.followee_id)),
    followsMe: new Set((b ?? []).map((r: { follower_id: string }) => r.follower_id)),
  };
}

async function cards(db: Db, uid: string, ids: string[]): Promise<UserCard[]> {
  const [list, rel] = await Promise.all([rows(db, ids), relation(db, uid, ids)]);
  return list
    .map((p) => {
      const [iFollow, followsMe] = [rel.iFollow.has(p.id), rel.followsMe.has(p.id)];
      // Instagram sehen nur Freunde und man selbst (so steht es im Profil und in der Datenschutzerklärung)
      const instagram = p.id === uid || (iFollow && followsMe) ? (p.instagram ?? null) : null;
      return { id: p.id, name: p.name || (p.username ? `@${p.username}` : "?"), username: p.username, instagram, iFollow, followsMe };
    })
    .sort((x, y) => x.name.localeCompare(y.name));
}

/* ---------- Benutzername ---------- */

/** Ist der Benutzername gültig und noch frei? (auch vor dem Login, für die Registrierung) */
export async function usernameFree(username: string): Promise<{ ok: boolean; error?: "format" | "taken" }> {
  const u = cleanUsername(username);
  if (!USERNAME.test(u)) return { ok: false, error: "format" };
  const db = supabaseService();
  if (!db) return { ok: true };
  const { data } = await db.from("profiles").select("id").eq("username", u).maybeSingle();
  if (!data) return { ok: true };
  const me = await currentUser();
  return data.id === me?.id ? { ok: true } : { ok: false, error: "taken" };
}

export async function getMyAccount(): Promise<{ username: string | null; newsletter: boolean; followers: number; following: number } | null> {
  const c = await ctx();
  if (!c) return null;
  const [{ data }, { count: followers }, { count: following }] = await Promise.all([
    c.db.from("profiles").select("username, newsletter").eq("id", c.uid).maybeSingle(),
    c.db.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", c.uid),
    c.db.from("user_follows").select("followee_id", { count: "exact", head: true }).eq("follower_id", c.uid),
  ]);
  return { username: (data?.username as string | null) ?? null, newsletter: Boolean(data?.newsletter), followers: followers ?? 0, following: following ?? 0 };
}

export async function setUsername(username: string): Promise<{ ok: boolean; error?: "login" | "format" | "taken" }> {
  const c = await ctx();
  if (!c) return { ok: false, error: "login" };
  const u = cleanUsername(username);
  const free = await usernameFree(u);
  if (!free.ok) return free;
  const { error } = await c.db.from("profiles").update({ username: u }).eq("id", c.uid);
  revalidatePath("/freunde");
  revalidatePath("/profil");
  // Gleichzeitig vergeben (unique index)
  return error ? { ok: false, error: "taken" } : { ok: true };
}

export async function setNewsletter(on: boolean): Promise<{ ok: boolean }> {
  const c = await ctx();
  if (!c) return { ok: false };
  const { error } = await c.db.from("profiles").update({ newsletter: Boolean(on), newsletter_at: on ? new Date().toISOString() : null }).eq("id", c.uid);
  return { ok: !error };
}

/* ---------- Folgen ---------- */

export async function followUser(id: string): Promise<{ ok: boolean; friends?: boolean; error?: "login" | "self" | "max" }> {
  const c = await ctx();
  if (!c) return { ok: false, error: "login" };
  if (!isUuid(id)) return { ok: false };
  if (id === c.uid) return { ok: false, error: "self" };
  const { data: target } = await c.db.from("profiles").select("id").eq("id", id).maybeSingle();
  if (!target) return { ok: false };
  const { count } = await c.db.from("user_follows").select("followee_id", { count: "exact", head: true }).eq("follower_id", c.uid);
  if ((count ?? 0) >= MAX_FOLLOWS) return { ok: false, error: "max" };
  const { error } = await c.db.from("user_follows").upsert({ follower_id: c.uid, followee_id: id }, { onConflict: "follower_id,followee_id", ignoreDuplicates: true });
  if (error) return { ok: false };
  // Folgt die andere Person schon zurück? Dann seid ihr Freunde.
  const { data: back } = await c.db.from("user_follows").select("follower_id").eq("follower_id", id).eq("followee_id", c.uid).maybeSingle();
  if (back)
    await c.db.from("friendships").upsert(
      [{ user_id: c.uid, friend_id: id }, { user_id: id, friend_id: c.uid }],
      { onConflict: "user_id,friend_id", ignoreDuplicates: true },
    );
  revalidatePath("/freunde");
  return { ok: true, friends: Boolean(back) };
}

/** Nicht mehr folgen. Damit endet auch die Freundschaft (beide sehen die Zusagen nicht mehr). */
export async function unfollowUser(id: string): Promise<{ ok: boolean }> {
  const c = await ctx();
  if (!c || !isUuid(id)) return { ok: false };
  await c.db.from("user_follows").delete().eq("follower_id", c.uid).eq("followee_id", id);
  const { data: was } = await c.db.from("friendships").delete().eq("user_id", c.uid).eq("friend_id", id).select("friend_id");
  // Der alte Einladungs-Link gilt nicht mehr, sonst könnte sich die Person damit selbst wieder als Freund eintragen
  if (was?.length) await c.db.from("profiles").update({ invite_code: null }).eq("id", c.uid);
  await c.db.from("friendships").delete().eq("user_id", id).eq("friend_id", c.uid);
  revalidatePath("/freunde");
  return { ok: true };
}

/** Follower und wem ich folge */
export async function getFollowLists(): Promise<FollowLists> {
  const c = await ctx();
  if (!c) return { followers: [], following: [] };
  const [{ data: a }, { data: b }] = await Promise.all([
    c.db.from("user_follows").select("follower_id").eq("followee_id", c.uid).limit(MAX_FOLLOWS),
    c.db.from("user_follows").select("followee_id").eq("follower_id", c.uid).limit(MAX_FOLLOWS),
  ]);
  const followerIds = (a ?? []).map((r: { follower_id: string }) => r.follower_id);
  const followingIds = (b ?? []).map((r: { followee_id: string }) => r.followee_id);
  const [followers, following] = await Promise.all([cards(c.db, c.uid, followerIds), cards(c.db, c.uid, followingIds)]);
  return { followers, following };
}

/** Leute suchen: nach @benutzername oder Name (nur für Eingeloggte, max. 20 Treffer) */
export async function searchUsers(q: string): Promise<UserCard[]> {
  const c = await ctx();
  if (!c) return [];
  const s = String(q ?? "").trim().replace(/^@/, "").slice(0, 30);
  if (s.length < 2) return [];
  // Zeichen, die in einem LIKE-Muster oder im Filter-Text eine Bedeutung haben, entfernen
  const safe = s.replace(/[%_,()*\\"']/g, "");
  if (safe.length < 2) return [];
  const { data } = await c.db
    .from("profiles")
    .select("id")
    .or(`username.ilike.${safe.toLowerCase()}%,name.ilike.%${safe}%`)
    .neq("id", c.uid)
    .limit(20);
  return cards(c.db, c.uid, (data ?? []).map((r: { id: string }) => r.id));
}

/** Öffentliche Seite /u/<benutzername>. Zusagen sieht nur, wer befreundet ist (gegenseitig folgt). */
export async function getUserPage(username: string): Promise<UserPage | null> {
  const db = supabaseService();
  const u = cleanUsername(username);
  if (!db || !USERNAME.test(u)) return null;
  const { data: p } = await db.from("profiles").select("id").eq("username", u).maybeSingle();
  if (!p) return null;
  const me = await currentUser();
  const uid = me?.id ?? "";
  const [[card], { count: followers }, { count: following }] = await Promise.all([
    uid ? cards(db, uid, [p.id]) : rows(db, [p.id]).then((r) => r.map((x) => ({ id: x.id, name: x.name || `@${u}`, username: x.username, instagram: null, iFollow: false, followsMe: false }))),
    db.from("user_follows").select("follower_id", { count: "exact", head: true }).eq("followee_id", p.id),
    db.from("user_follows").select("followee_id", { count: "exact", head: true }).eq("follower_id", p.id),
  ]);
  if (!card) return null;
  const self = uid === p.id;
  const friends = self || (card.iFollow && card.followsMe);
  let going: string[] = [];
  if (friends) {
    const { data } = await db.from("attendances").select("event_id").eq("user_id", p.id).limit(200);
    going = (data ?? []).map((r: { event_id: string }) => r.event_id);
  }
  return { ...card, followers: followers ?? 0, following: following ?? 0, self, friends, going };
}
