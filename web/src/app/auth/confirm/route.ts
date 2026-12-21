import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/next-path";
import { supabaseServer } from "@/lib/supabase/server";

// Link aus unseren eigenen E-Mail-Vorlagen (web/supabase/email/): .../auth/confirm?token_hash=...&type=...
// Funktioniert auch, wenn man die Mail in einem anderen Browser oder einer anderen App öffnet
// als dem, in dem man sich registriert hat.
const TYPES = ["signup", "magiclink", "recovery", "email_change", "email", "invite"];

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const tokenHash = p.get("token_hash");
  const type = p.get("type") ?? "";
  const sb = await supabaseServer();
  let ok = false;
  if (sb && tokenHash && TYPES.includes(type)) ok = !(await sb.auth.verifyOtp({ type: type as EmailOtpType, token_hash: tokenHash })).error;
  let target = "/login?fehler=link";
  if (ok) {
    if (type === "recovery") target = "/passwort";
    else if (type === "signup") target = safeNext(request.cookies.get("next")?.value) === "/" ? "/willkommen" : safeNext(request.cookies.get("next")?.value);
    else target = safeNext(request.cookies.get("next")?.value);
  }
  const res = NextResponse.redirect(new URL(target, request.url));
  if (ok) res.cookies.delete("next");
  return res;
}
