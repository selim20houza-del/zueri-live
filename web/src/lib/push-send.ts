import "server-only";
import webpush from "web-push";
import type { supabaseService } from "@/lib/supabase/service";
import { PUSH_TIMEOUT_MS, isPushEndpoint } from "@/lib/push-endpoint";

type Db = NonNullable<ReturnType<typeof supabaseService>>;
export type PushDevice = { endpoint: string; p256dh: string; auth: string };

/** So viele Geräte gleichzeitig, damit wenige langsame Adressen nicht alle anderen aufhalten */
const PARALLEL = 25;
/** Danach keine neuen mehr beginnen (die Route darf höchstens 60 Sekunden laufen) */
const BUDGET_MS = 45_000;

const bytes = (s: string) => Buffer.from(s, "base64url").length;
/** Ein echtes Gerät hat immer einen 65-Byte-Schlüssel und mindestens 16 Byte «auth» */
const validKeys = (d: PushDevice) => bytes(d.p256dh) === 65 && bytes(d.auth) >= 16;

/**
 * Schickt allen Geräten ihre Nachricht, mehrere gleichzeitig. Abgemeldete und ungültige Geräte
 * werden gelöscht. «missed»: vorübergehender Fehler oder keine Zeit mehr, später nochmals versuchen.
 */
export async function sendPushes<T extends PushDevice>(db: Db, devices: T[], payload: (d: T) => string, ttl: number) {
  const end = Date.now() + BUDGET_MS;
  const missed: string[] = [];
  const gone: string[] = [];
  const ok: string[] = [];
  const failed: string[] = [];
  let sent = 0;
  let next = 0;
  const worker = async () => {
    while (next < devices.length) {
      const d = devices[next++];
      if (Date.now() > end) {
        missed.push(d.endpoint);
        continue;
      }
      if (!isPushEndpoint(d.endpoint) || !validKeys(d)) {
        gone.push(d.endpoint);
        continue;
      }
      try {
        await webpush.sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, payload(d), { TTL: ttl, timeout: PUSH_TIMEOUT_MS });
        sent++;
        ok.push(d.endpoint);
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        // 404/410: Benachrichtigungen abbestellt oder App gelöscht
        if (status === 404 || status === 410) gone.push(d.endpoint);
        else {
          missed.push(d.endpoint);
          failed.push(d.endpoint);
        }
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL, devices.length) }, worker));
  for (let i = 0; i < gone.length; i += 50) await db.from("push_subscriptions").delete().in("endpoint", gone.slice(i, i + 50));
  // Fehler nur zählen, wenn der gleiche Push-Dienst sonst funktioniert hat (sonst liegt es an ihm oder an uns).
  // Nach 5 Tagen mit Fehlern löscht push_result() das Gerät. Vor Migration 0028 passiert nichts.
  const host = (e: string) => new URL(e).host;
  const working = new Set(ok.map(host));
  const bad = failed.filter((e) => working.has(host(e)));
  if (ok.length) await db.rpc("push_result", { p_ok: ok, p_failed: bad });
  return { sent, gone: gone.length, missed };
}
