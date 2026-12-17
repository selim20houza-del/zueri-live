"use server";
import { revalidatePath } from "next/cache";
import { runOffice } from "@/lib/office/rounds";
import { isAdmin } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

/** Knopf «Runde jetzt starten» im Büro */
export async function runRoundNow() {
  if (!(await isAdmin())) throw new Error("Nur für Admins");
  const sb = supabaseService();
  if (!sb) throw new Error("SUPABASE_SECRET_KEY fehlt in Vercel");
  await runOffice(sb, "manual");
  revalidatePath("/admin/buero");
}
