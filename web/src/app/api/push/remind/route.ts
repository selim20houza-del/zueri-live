import { NextResponse, type NextRequest } from "next/server";
import webpush from "web-push";
import { supabaseService } from "@/lib/supabase/service";
import { remindMessage, type PushHit } from "@/lib/push-message";
import type { Lang } from "@/lib/types";
import { PUSH_TIMEOUT_MS, isPushEndpoint } from "@/lib/push-endpoint";

/**
 * Erinnerung am Morgen des Event-Tags: «Heute steht an …» für Events, die man gemerkt hat
 * oder zu denen man hingeht. Höchstens eine Nachricht pro Gerät und Tag (siehe push_today() in 0015_social.sql).
 * Wird von Vercel Cron aufgerufen (siehe vercel.json), gleiche Umgebungsvariablen wie /api/push/send.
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

  const { data, error } = await sb.rpc("push_today");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  let gone = 0;
  let failed = 0;
  for (const r of (data ?? []) as Row[]) {
    if (!isPushEndpoint(r.endpoint)) {
      failed++;
      continue;
    }
    const payload = JSON.stringify(remindMessage(r.lang, r.total, r.events));
    try {
      await webpush.sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, payload, { TTL: 6 * 3600, timeout: PUSH_TIMEOUT_MS });
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await sb.from("push_subscriptions").delete().eq("endpoint", r.endpoint);
        gone++;
      } else failed++;
    }
  }
  return NextResponse.json({ sent, gone, failed });
}
