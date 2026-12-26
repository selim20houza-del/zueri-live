"use server";
import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

/*
 * Freunde und Crews. Alles läuft über den Server mit dem Secret Key; die Tabellen sind über die
 * öffentliche API gesperrt (Migration 0015). Darum prüft jede Funktion hier selbst, wer eingeloggt
 * ist und ob die Person zur Crew gehört.
 */

export type Person = { id: string; name: string; instagram?: string | null };
export type Vote = "ja" | "vielleicht" | "nein";
export type CrewPlan = { id: string; eventId: string; createdBy: string | null; votes: { userId: string; vote: Vote }[] };
export type Crew = { id: string; name: string; code: string; members: Person[]; plans: CrewPlan[] };
export type CrewShort = { id: string; name: string; members: number; planned: string[] };
export type Me = { id: string; name: string | null; code: string };

const MAX_CREWS = 15;
const MAX_MEMBERS = 30;
const MAX_FRIENDS = 300;

const ALPHA = "abcdefghjkmnpqrstuvwxyz23456789";
const newCode = (n = 10) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => ALPHA[b % ALPHA.length]).join("");
const cleanName = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, 30);
const isCode = (s: string) => /^[a-z0-9]{6,16}$/.test(s);
const isUuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);

async function ctx() {
  const [user, db] = [await currentUser(), supabaseService()];
  return user && db ? { uid: user.id, db } : null;
}

async function names(db: NonNullable<ReturnType<typeof supabaseService>>, ids: string[]): Promise<Map<string, string>> {
  if (!ids.length) return new Map();
  const { data } = await db.from("profiles").select("id, name").in("id", ids);
  return new Map((data ?? []).map((p: { id: string; name: string | null }) => [p.id, p.name || "?"]));
}

async function isMember(db: NonNullable<ReturnType<typeof supabaseService>>, crewId: string, uid: string) {
  const { data } = await db.from("crew_members").select("user_id").eq("crew_id", crewId).eq("user_id", uid).maybeSingle();
  return Boolean(data);
}

/* ---------- Ich ---------- */

/** Eigener Name und Einladungs-Code (der Code wird beim ersten Mal erstellt) */
export async function getMe(): Promise<Me | null> {
  const c = await ctx();
  if (!c) return null;
  const { data } = await c.db.from("profiles").select("name, invite_code").eq("id", c.uid).maybeSingle();
  let code = data?.invite_code as string | null;
  if (!code) {
    code = newCode();
    await c.db.from("profiles").update({ invite_code: code }).eq("id", c.uid);
  }
  return { id: c.uid, name: (data?.name as string | null) ?? null, code };
}

export async function setName(name: string): Promise<{ ok: boolean; error?: "short" | "login" }> {
  const c = await ctx();
  if (!c) return { ok: false, error: "login" };
  const n = cleanName(name);
  if (n.length < 2) return { ok: false, error: "short" };
  const { error } = await c.db.from("profiles").update({ name: n }).eq("id", c.uid);
  revalidatePath("/freunde");
  return { ok: !error };
}

/* ---------- Freunde ---------- */

export async function getFriends(): Promise<Person[]> {
  const c = await ctx();
  if (!c) return [];
  const { data } = await c.db.from("friendships").select("friend_id").eq("user_id", c.uid).limit(MAX_FRIENDS);
  const ids = (data ?? []).map((r: { friend_id: string }) => r.friend_id);
  const n = await names(c.db, ids);
  // Instagram separat laden (Spalte kommt mit Migration 0017; fehlt sie, bleibt es leer)
  const ig = new Map<string, string>();
  if (ids.length) {
    const { data: rows, error } = await c.db.from("profiles").select("id, instagram").in("id", ids);
    if (!error) for (const r of (rows ?? []) as { id: string; instagram: string | null }[]) if (r.instagram) ig.set(r.id, r.instagram);
  }
  return ids.map((id) => ({ id, name: n.get(id) ?? "?", instagram: ig.get(id) ?? null })).sort((a, b) => a.name.localeCompare(b.name));
}

/** Wer hat mich eingeladen? (für die Seite /f/[code]) */
export async function inviteInfo(code: string): Promise<{ inviter: Person | null; self: boolean; already: boolean; loggedIn: boolean }> {
  const db = supabaseService();
  const user = await currentUser();
  const empty = { inviter: null, self: false, already: false, loggedIn: Boolean(user) };
  if (!db || !isCode(code)) return empty;
  const { data } = await db.from("profiles").select("id, name").eq("invite_code", code).maybeSingle();
  if (!data) return empty;
  const inviter = { id: data.id as string, name: (data.name as string | null) || "?" };
  let already = false;
  if (user && user.id !== inviter.id) {
    const { data: f } = await db.from("friendships").select("user_id").eq("user_id", user.id).eq("friend_id", inviter.id).maybeSingle();
    already = Boolean(f);
  }
  return { inviter, self: user?.id === inviter.id, already, loggedIn: Boolean(user) };
}

export async function acceptFriend(code: string, myName?: string): Promise<{ ok: boolean; error?: "login" | "code" | "self" | "name" }> {
  const c = await ctx();
  if (!c) return { ok: false, error: "login" };
  if (!isCode(code)) return { ok: false, error: "code" };
  const { data: inv } = await c.db.from("profiles").select("id").eq("invite_code", code).maybeSingle();
  if (!inv) return { ok: false, error: "code" };
  if (inv.id === c.uid) return { ok: false, error: "self" };
  if (myName !== undefined) {
    const r = await setName(myName);
    if (!r.ok) return { ok: false, error: "name" };
  }
  const { error } = await c.db.from("friendships").upsert(
    [{ user_id: c.uid, friend_id: inv.id }, { user_id: inv.id, friend_id: c.uid }],
    { onConflict: "user_id,friend_id", ignoreDuplicates: true },
  );
  // Freunde folgen sich gegenseitig (Migration 0026; fehlt die Tabelle noch, passiert nichts)
  if (!error)
    await c.db.from("user_follows").upsert(
      [{ follower_id: c.uid, followee_id: inv.id }, { follower_id: inv.id, followee_id: c.uid }],
      { onConflict: "follower_id,followee_id", ignoreDuplicates: true },
    );
  revalidatePath("/freunde");
  return { ok: !error };
}

export async function removeFriend(friendId: string): Promise<{ ok: boolean }> {
  const c = await ctx();
  if (!c || !isUuid(friendId)) return { ok: false };
  await c.db.from("friendships").delete().eq("user_id", c.uid).eq("friend_id", friendId);
  await c.db.from("friendships").delete().eq("user_id", friendId).eq("friend_id", c.uid);
  await c.db.from("user_follows").delete().eq("follower_id", c.uid).eq("followee_id", friendId);
  // Der alte Einladungs-Link gilt nicht mehr (getMe erstellt einen neuen), sonst könnte sich die
  // entfernte Person damit selbst wieder als Freund eintragen
  await c.db.from("profiles").update({ invite_code: null }).eq("id", c.uid);
  await c.db.from("user_follows").delete().eq("follower_id", friendId).eq("followee_id", c.uid);
  revalidatePath("/freunde");
  return { ok: true };
}

/** Welche Freunde gehen an welche Events? (Event-ID → Namen) */
export async function friendsGoing(): Promise<Record<string, string[]>> {
  const c = await ctx();
  if (!c) return {};
  const { data: fr } = await c.db.from("friendships").select("friend_id").eq("user_id", c.uid).limit(MAX_FRIENDS);
  const ids = (fr ?? []).map((r: { friend_id: string }) => r.friend_id);
  if (!ids.length) return {};
  const [{ data: att }, n] = await Promise.all([
    c.db.from("attendances").select("user_id, event_id").in("user_id", ids),
    names(c.db, ids),
  ]);
  const out: Record<string, string[]> = {};
  for (const a of (att ?? []) as { user_id: string; event_id: string }[]) (out[a.event_id] ??= []).push(n.get(a.user_id) ?? "?");
  return out;
}

/* ---------- Crews ---------- */

export async function getCrews(): Promise<CrewShort[]> {
  const c = await ctx();
  if (!c) return [];
  const { data: mine } = await c.db.from("crew_members").select("crew_id").eq("user_id", c.uid);
  const ids = (mine ?? []).map((r: { crew_id: string }) => r.crew_id);
  if (!ids.length) return [];
  const [{ data: crews }, { data: mem }, { data: plans }] = await Promise.all([
    c.db.from("crews").select("id, name, created_at").in("id", ids).order("created_at"),
    c.db.from("crew_members").select("crew_id").in("crew_id", ids),
    c.db.from("crew_plans").select("crew_id, event_id").in("crew_id", ids),
  ]);
  return (crews ?? []).map((cr: { id: string; name: string }) => ({
    id: cr.id,
    name: cr.name,
    members: (mem ?? []).filter((m: { crew_id: string }) => m.crew_id === cr.id).length,
    planned: (plans ?? []).filter((p: { crew_id: string }) => p.crew_id === cr.id).map((p: { event_id: string }) => p.event_id),
  }));
}

export async function getCrew(id: string): Promise<Crew | null> {
  const c = await ctx();
  if (!c || !isUuid(id) || !(await isMember(c.db, id, c.uid))) return null;
  const [{ data: crew }, { data: mem }, { data: plans }] = await Promise.all([
    c.db.from("crews").select("id, name, code").eq("id", id).maybeSingle(),
    c.db.from("crew_members").select("user_id, joined_at").eq("crew_id", id).order("joined_at"),
    c.db.from("crew_plans").select("id, event_id, created_by").eq("crew_id", id),
  ]);
  if (!crew) return null;
  const planIds = (plans ?? []).map((p: { id: string }) => p.id);
  const { data: votes } = planIds.length
    ? await c.db.from("crew_votes").select("plan_id, user_id, vote").in("plan_id", planIds)
    : { data: [] };
  const memberIds = (mem ?? []).map((m: { user_id: string }) => m.user_id);
  const n = await names(c.db, memberIds);
  return {
    id: crew.id,
    name: crew.name,
    code: crew.code,
    members: memberIds.map((uid: string) => ({ id: uid, name: n.get(uid) ?? "?" })),
    plans: (plans ?? []).map((p: { id: string; event_id: string; created_by: string | null }) => ({
      id: p.id,
      eventId: p.event_id,
      createdBy: p.created_by,
      votes: (votes ?? [])
        .filter((v: { plan_id: string }) => v.plan_id === p.id)
        .map((v: { user_id: string; vote: Vote }) => ({ userId: v.user_id, vote: v.vote })),
    })),
  };
}

export async function createCrew(name: string): Promise<{ id?: string; error?: "login" | "name" | "max" | "fail" }> {
  const c = await ctx();
  if (!c) return { error: "login" };
  const n = String(name ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
  if (!n) return { error: "name" };
  const { count } = await c.db.from("crew_members").select("crew_id", { count: "exact", head: true }).eq("user_id", c.uid);
  if ((count ?? 0) >= MAX_CREWS) return { error: "max" };
  const { data, error } = await c.db.from("crews").insert({ name: n, code: newCode(), created_by: c.uid }).select("id").single();
  if (error || !data) return { error: "fail" };
  await c.db.from("crew_members").insert({ crew_id: data.id, user_id: c.uid });
  revalidatePath("/crews");
  return { id: data.id };
}

export async function crewInviteInfo(code: string): Promise<{ crew: { id: string; name: string; members: string[] } | null; member: boolean; loggedIn: boolean }> {
  const db = supabaseService();
  const user = await currentUser();
  const empty = { crew: null, member: false, loggedIn: Boolean(user) };
  if (!db || !isCode(code)) return empty;
  const { data: crew } = await db.from("crews").select("id, name").eq("code", code).maybeSingle();
  if (!crew) return empty;
  const { data: mem } = await db.from("crew_members").select("user_id").eq("crew_id", crew.id).order("joined_at").limit(MAX_MEMBERS);
  const ids = (mem ?? []).map((m: { user_id: string }) => m.user_id);
  const n = await names(db, ids);
  return {
    crew: { id: crew.id, name: crew.name, members: ids.map((i: string) => n.get(i) ?? "?") },
    member: Boolean(user && ids.includes(user.id)),
    loggedIn: Boolean(user),
  };
}

export async function joinCrew(code: string, myName?: string): Promise<{ id?: string; error?: "login" | "code" | "full" | "max" | "name" }> {
  const c = await ctx();
  if (!c) return { error: "login" };
  if (!isCode(code)) return { error: "code" };
  const { data: crew } = await c.db.from("crews").select("id").eq("code", code).maybeSingle();
  if (!crew) return { error: "code" };
  if (await isMember(c.db, crew.id, c.uid)) return { id: crew.id };
  const [{ count: members }, { count: mine }] = await Promise.all([
    c.db.from("crew_members").select("user_id", { count: "exact", head: true }).eq("crew_id", crew.id),
    c.db.from("crew_members").select("crew_id", { count: "exact", head: true }).eq("user_id", c.uid),
  ]);
  if ((members ?? 0) >= MAX_MEMBERS) return { error: "full" };
  if ((mine ?? 0) >= MAX_CREWS) return { error: "max" };
  if (myName !== undefined) {
    const r = await setName(myName);
    if (!r.ok) return { error: "name" };
  }
  await c.db.from("crew_members").insert({ crew_id: crew.id, user_id: c.uid });
  revalidatePath("/crews");
  return { id: crew.id };
}

export async function leaveCrew(crewId: string): Promise<{ ok: boolean }> {
  const c = await ctx();
  if (!c || !isUuid(crewId) || !(await isMember(c.db, crewId, c.uid))) return { ok: false };
  await c.db.from("crew_members").delete().eq("crew_id", crewId).eq("user_id", c.uid);
  // Eigene Stimmen in dieser Crew entfernen
  const { data: plans } = await c.db.from("crew_plans").select("id").eq("crew_id", crewId);
  const ids = (plans ?? []).map((p: { id: string }) => p.id);
  if (ids.length) await c.db.from("crew_votes").delete().eq("user_id", c.uid).in("plan_id", ids);
  // Letzte Person weg: Crew löschen
  const { count, error } = await c.db.from("crew_members").select("user_id", { count: "exact", head: true }).eq("crew_id", crewId);
  if (!error && count === 0) await c.db.from("crews").delete().eq("id", crewId);
  revalidatePath("/crews");
  return { ok: true };
}

/** Event in einer Crew vorschlagen; wer vorschlägt, ist automatisch dabei */
export async function planEvent(crewId: string, eventId: string): Promise<{ ok: boolean; error?: "login" | "member" | "event" }> {
  const c = await ctx();
  if (!c) return { ok: false, error: "login" };
  if (!isUuid(crewId) || !(await isMember(c.db, crewId, c.uid))) return { ok: false, error: "member" };
  const { data: ev } = await c.db.from("events").select("id").eq("id", eventId).eq("status", "published").maybeSingle();
  if (!ev) return { ok: false, error: "event" };
  const { data: old } = await c.db.from("crew_plans").select("id").eq("crew_id", crewId).eq("event_id", eventId).maybeSingle();
  const { data: plan } = old
    ? { data: old }
    : await c.db.from("crew_plans").insert({ crew_id: crewId, event_id: eventId, created_by: c.uid }).select("id").single();
  if (plan) await c.db.from("crew_votes").upsert({ plan_id: plan.id, user_id: c.uid, vote: "ja", updated_at: new Date().toISOString() });
  revalidatePath(`/crews/${crewId}`);
  revalidatePath(`/events/${eventId}`);
  return { ok: Boolean(plan) };
}

export async function votePlan(planId: string, vote: Vote): Promise<{ ok: boolean }> {
  const c = await ctx();
  if (!c || !isUuid(planId) || !["ja", "vielleicht", "nein"].includes(vote)) return { ok: false };
  const { data: plan } = await c.db.from("crew_plans").select("crew_id").eq("id", planId).maybeSingle();
  if (!plan || !(await isMember(c.db, plan.crew_id, c.uid))) return { ok: false };
  const { error } = await c.db.from("crew_votes").upsert({ plan_id: planId, user_id: c.uid, vote, updated_at: new Date().toISOString() });
  revalidatePath(`/crews/${plan.crew_id}`);
  return { ok: !error };
}

export async function removePlan(planId: string): Promise<{ ok: boolean }> {
  const c = await ctx();
  if (!c || !isUuid(planId)) return { ok: false };
  const { data: plan } = await c.db.from("crew_plans").select("crew_id, created_by").eq("id", planId).maybeSingle();
  if (!plan || !(await isMember(c.db, plan.crew_id, c.uid))) return { ok: false };
  await c.db.from("crew_plans").delete().eq("id", planId);
  revalidatePath(`/crews/${plan.crew_id}`);
  return { ok: true };
}
