import { NextResponse, type NextRequest } from "next/server";
import { runOffice } from "@/lib/office/rounds";
import { supabaseService } from "@/lib/supabase/service";

/**
 * Tägliche Runde des digitalen Büros (Vercel Cron, siehe vercel.json).
 * Vercel schickt CRON_SECRET mit; ohne dieses Passwort passiert nichts.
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
    const rounds = await runOffice(sb, "cron");
    return NextResponse.json(rounds.map((r) => ({ member: r.member, status: r.status })));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
