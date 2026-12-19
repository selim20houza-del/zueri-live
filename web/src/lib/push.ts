"use client";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Push-Benachrichtigungen im Browser.
 *   unsupported  Browser kann es nicht (oder App ist noch nicht fertig eingerichtet)
 *   ios          iPhone/iPad im Safari-Tab: geht erst, wenn die App auf dem Home-Bildschirm ist
 *   denied       Person hat Benachrichtigungen blockiert
 *   off / on     ausgeschaltet / eingeschaltet
 */
export type PushState = "unsupported" | "ios" | "denied" | "off" | "on";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

function keyBytes(base64: string) {
  const pad = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

const supported = () =>
  typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const isIosTab = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.matchMedia("(display-mode: standalone)").matches;

async function registration() {
  return navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
}

/** Service Worker anmelden und aktuellen Zustand bestimmen */
export async function pushInit(): Promise<PushState> {
  if (!VAPID) return "unsupported";
  if (!supported()) return typeof navigator !== "undefined" && isIosTab() ? "ios" : "unsupported";
  if (Notification.permission === "denied") return "denied";
  try {
    const reg = await registration();
    const sub = await reg.pushManager.getSubscription();
    return sub && Notification.permission === "granted" ? "on" : "off";
  } catch {
    return "unsupported";
  }
}

async function save(sb: SupabaseClient, sub: PushSubscription, follows: string[], lang: string) {
  const j = sub.toJSON();
  const { error } = await sb.rpc("push_subscribe", {
    p_endpoint: j.endpoint,
    p_p256dh: j.keys?.p256dh,
    p_auth: j.keys?.auth,
    p_follows: follows,
    p_lang: lang,
  });
  if (error) throw error;
}

/** Einschalten: fragt nach Erlaubnis (muss aus einem Klick heraus aufgerufen werden) */
export async function pushEnable(sb: SupabaseClient, follows: string[], lang: string): Promise<PushState> {
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return perm === "denied" ? "denied" : "off";
  const reg = await registration();
  await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID) }));
  await save(sb, sub, follows, lang);
  return "on";
}

/** Ausschalten */
export async function pushDisable(sb: SupabaseClient): Promise<PushState> {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) {
    await sb.rpc("push_unsubscribe", { p_endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
  return "off";
}

/** Folgen-Liste und Sprache beim Server aktuell halten */
export async function pushSync(sb: SupabaseClient, follows: string[], lang: string) {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await save(sb, sub, follows, lang);
}

/** Merkliste und Zusagen melden, damit am Event-Tag eine Erinnerung kommt (Migration 0015) */
export async function pushRemindSync(sb: SupabaseClient, events: string[]) {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (sub) await sb.rpc("push_remind", { p_endpoint: sub.endpoint, p_events: events.slice(0, 300) });
}

/** Wochen-Tipp am Donnerstag ein- oder ausschalten (Migration 0017) */
export async function pushTippSet(sb: SupabaseClient, on: boolean) {
  const reg = await navigator.serviceWorker.getRegistration("/");
  const sub = await reg?.pushManager.getSubscription();
  if (!sub) return;
  const { error } = await sb.rpc("push_tipp_set", { p_endpoint: sub.endpoint, p_on: on });
  if (error) throw error;
}
