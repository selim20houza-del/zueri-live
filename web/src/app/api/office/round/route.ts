import { NextResponse, type NextRequest } from "next/server";
import { runOffice } from "@/lib/office/rounds";
import { supabaseService } from "@/lib/supabase/service";
import { cleanupFlyers } from "@/lib/flyer-cleanup";
import { cleanupMedia } from "@/lib/media-cleanup";

/**
 * Tägliche Runde des digitalen Büros (Vercel Cron, siehe vercel.json).
 * Vercel schickt CRON_SECRET mit; ohne dieses Passwort passiert nichts.
 * Räumt dabei auch nicht verwendete Flyer aus dem Einreich-Formular und abgebrochene oder abgelehnte Gäste-Uploads auf.
 */
export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const sb = supabaseService();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 503 });
  try {
    const flyers = await cleanupFlyers(sb).catch(() => ({ removed: -1 }));
    const media = await cleanupMedia(sb).catch(() => ({ removed: -1 }));
    // Zähler der Tageslimits (gehashte IP-Adressen) nach einem Tag löschen
    await sb.rpc("rate_purge");
    const rounds = await runOffice(sb, "cron");
    return NextResponse.json({ rounds: rounds.map((r) => ({ member: r.member, status: r.status })), flyersRemoved: flyers.removed, mediaRemoved: media.removed });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
