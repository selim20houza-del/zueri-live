import { NextResponse, type NextRequest } from "next/server";
import webpush from "web-push";
import { supabaseService } from "@/lib/supabase/service";
import { pushMessage, type PushHit } from "@/lib/push-message";
import type { Lang } from "@/lib/types";
import { sendPushes } from "@/lib/push-send";

/**
 * Schickt einmal am Tag die Benachrichtigungen «Neues Event von jemandem, dem du folgst».
 * Wird von Vercel Cron aufgerufen (siehe vercel.json). Vercel schickt dabei CRON_SECRET mit.
 *
 * Nötige Umgebungsvariablen (nur auf dem Server, nie im Repository):
 *   SUPABASE_SECRET_KEY            geheimer Schlüssel aus Supabase (Settings > API Keys)
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY   öffentlicher Push-Schlüssel
 *   VAPID_PRIVATE_KEY              privater Push-Schlüssel
 *   CRON_SECRET                    zufälliges Passwort, damit niemand sonst Nachrichten auslösen kann
 */
export const runtime = "nodejs";
export const maxDuration = 60;

type Row = { endpoint: string; p256dh: string; auth: string; lang: Lang; total: number; events: PushHit[] };

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const sb = supabaseService();
  const vapidPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const vapidPrivate = process.env.VAPID_PRIVATE_KEY;
  if (!sb || !vapidPublic || !vapidPrivate) {
    return NextResponse.json({ error: "push not configured" }, { status: 503 });
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://place-to-be-bay.vercel.app", vapidPublic, vapidPrivate);

  const start = Date.now();
  const { data, error } = await sb.rpc("push_batch");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const { sent, gone, missed } = await sendPushes(sb, (data ?? []) as Row[], (r) => JSON.stringify(pushMessage(r.lang, r.total, r.events)), 12 * 3600);
  // push_batch() hat alle Geräte schon als benachrichtigt markiert. Wer nichts bekommen hat, ist morgen nochmals dran.
  const yesterday = new Date(start - 86400000).toISOString();
  for (let i = 0; i < missed.length; i += 50) {
    await sb.from("push_subscriptions").update({ checked_at: yesterday }).in("endpoint", missed.slice(i, i + 50));
  }
  return NextResponse.json({ sent, gone, failed: missed.length });
}
