import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Hierhin führt der Login-Link aus der E-Mail.
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const sb = await supabaseServer();
  if (code && sb) await sb.auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL("/", request.url));
}
