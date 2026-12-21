import { NextResponse, type NextRequest } from "next/server";
import { runAutopost } from "@/lib/instagram/autopost";
import { supabaseService } from "@/lib/supabase/service";

/**
 * Postet fällige, freigegebene Reels auf @placetobezh (Vercel Schedule, alle 15 Minuten, siehe vercel.json).
 * Vercel schickt CRON_SECRET mit; ohne dieses Passwort passiert nichts.
 * Vorschau-Versionen (Pull Requests) posten nie, nur die Live-App.
 */
export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (process.env.VERCEL_ENV !== "production") return NextResponse.json({ result: "skipped (not production)" });
  const sb = supabaseService();
  if (!sb) return NextResponse.json({ error: "not configured" }, { status: 503 });
  try {
    const r = await runAutopost(sb);
    return NextResponse.json(r, { status: r.result === "failed" ? 500 : 200 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
