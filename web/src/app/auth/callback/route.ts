import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/next-path";
import { supabaseServer } from "@/lib/supabase/server";

// Hierhin führt der Link aus der E-Mail (Standard-Vorlage von Supabase, Login-Code im Browser).
// Kam man von einer Einladung (Freund oder Crew), geht es danach dorthin zurück (Cookie «next»).
// Klappt der Code nicht (abgelaufen oder in einem anderen Browser geöffnet), zurück zum Login mit Hinweis.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const sb = await supabaseServer();
  let ok = false;
  if (code && sb) ok = !(await sb.auth.exchangeCodeForSession(code)).error;
  const target = ok ? safeNext(request.cookies.get("next")?.value) : "/login?fehler=link";
  const res = NextResponse.redirect(new URL(target, request.url));
  if (ok) res.cookies.delete("next");
  return res;
}
