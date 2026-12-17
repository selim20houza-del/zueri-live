"use server";
import { revalidatePath } from "next/cache";
import { runOffice } from "@/lib/office/rounds";
import { isAdmin, supabaseServer } from "@/lib/supabase/server";
import { supabaseService } from "@/lib/supabase/service";

/** Knopf «Runde jetzt starten» im Büro */
export async function runRoundNow() {
  if (!(await isAdmin())) throw new Error("Nur für Admins");
  const sb = supabaseService();
  if (!sb) throw new Error("SUPABASE_SECRET_KEY fehlt in Vercel");
  await runOffice(sb, "manual");
  revalidatePath("/admin/buero");
}

/** Korb: Aufgabe abhaken oder zurück in den Korb legen */
export async function setTaskDone(formData: FormData) {
  if (!(await isAdmin())) throw new Error("Nur für Admins");
  const id = Number(formData.get("id"));
  const done = formData.get("done") === "1";
  const sb = await supabaseServer();
  if (!sb || !id) return;
  const { error } = await sb
    .from("office_tasks")
    .update(done ? { done_at: new Date().toISOString(), done_by: "du" } : { done_at: null, done_by: null })
    .eq("id", id);
  if (error) throw error;
  revalidatePath("/admin/buero");
}
