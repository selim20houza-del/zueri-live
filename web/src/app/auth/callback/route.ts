import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Hierhin führt der Login-Link aus der E-Mail.
// Ein Cookie «next» (z. B. von der Freundes-Einladung) bestimmt, wohin es danach geht.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const sb = await supabaseServer();
  if (code && sb) await sb.auth.exchangeCodeForSession(code);
  let next = "/";
  try {
    const raw = decodeURIComponent(request.cookies.get("next")?.value ?? "");
    // Nur Pfade innerhalb der App (keine fremden Seiten)
    if (/^\/[a-zA-Z0-9/_-]{0,100}$/.test(raw) && !raw.startsWith("//")) next = raw;
  } catch {}
  const res = NextResponse.redirect(new URL(next, request.url));
  res.cookies.delete("next");
  return res;
}
