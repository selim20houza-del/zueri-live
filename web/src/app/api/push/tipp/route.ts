import { NextResponse, type NextRequest } from "next/server";
import webpush from "web-push";
import { getEvents } from "@/lib/data";
import { tl } from "@/lib/i18n";
import { tippMessage, type TippHit } from "@/lib/push-message";
import { supabaseService } from "@/lib/supabase/service";
import { weekendTop } from "@/lib/tipp";
import { dayShort } from "@/lib/time";
import type { Lang } from "@/lib/types";
import { PUSH_TIMEOUT_MS, isPushEndpoint } from "@/lib/push-endpoint";

/**
 * Wochen-Tipp: Donnerstagabend eine Nachricht mit den 5 heissesten Partys fürs Wochenende an alle,
 * die Benachrichtigungen an und den Tipp nicht abgeschaltet haben (push_tipp_targets() in Migration 0023).
 * Wird von Vercel Cron aufgerufen (vercel.json), gleiche Umgebungsvariablen wie /api/push/send.
 */
export const runtime = "nodejs";
export const maxDuration = 60;

type Row = { endpoint: string; p256dh: string; auth: string; lang: Lang };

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

  const top = weekendTop(await getEvents());
  if (!top.length) return NextResponse.json({ sent: 0, note: "no parties this weekend" });
  const hits = (lang: Lang): TippHit[] =>
    top.map((e) => ({ id: e.id, title: tl(e.title, lang), day: dayShort(e.startsAt, lang), venue: e.venue.name }));
  const payload = { de: JSON.stringify(tippMessage("de", hits("de"))), en: JSON.stringify(tippMessage("en", hits("en"))) };

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://place-to-be-bay.vercel.app", vapidPublic, vapidPrivate);
  const { data, error } = await sb.rpc("push_tipp_targets");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let sent = 0;
  let gone = 0;
  let failed = 0;
  for (const r of (data ?? []) as Row[]) {
    if (!isPushEndpoint(r.endpoint)) {
      failed++;
      continue;
    }
    try {
      await webpush.sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, payload[r.lang === "en" ? "en" : "de"], { TTL: 12 * 3600, timeout: PUSH_TIMEOUT_MS });
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) {
        await sb.from("push_subscriptions").delete().eq("endpoint", r.endpoint);
        gone++;
      } else failed++;
    }
  }
  return NextResponse.json({ sent, gone, failed, parties: top.length });
}
