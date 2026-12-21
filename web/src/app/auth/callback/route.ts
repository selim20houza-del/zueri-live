import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Hierhin führt der Login-Link aus der E-Mail.
// Kam man von einer Einladung (Freund oder Crew), geht es danach dorthin zurück (Cookie «next»).
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const sb = await supabaseServer();
  if (code && sb) await sb.auth.exchangeCodeForSession(code);
  const next = request.cookies.get("next")?.value ?? "";
  // Auch zurück zum Veranstalter-Bereich, wenn man von dort zum Login kam
  const safe = /^\/(f|c)\/[a-z0-9]{6,16}$/.test(next) || next === "/veranstalter" ? next : "/";
  const res = NextResponse.redirect(new URL(safe, request.url));
  res.cookies.delete("next");
  return res;
}
