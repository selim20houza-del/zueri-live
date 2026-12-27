"use client";
import { useRef, useState } from "react";
import { deleteMyAccount } from "@/lib/account";
import { LEGAL } from "@/lib/legal";
import { pushDisable } from "@/lib/push";
import { supabaseBrowser } from "@/lib/supabase/client";
import { useApp } from "./Providers";

/** Konto selbst löschen (ganz unten im Profil), mit Rückfrage */
export default function DeleteAccount() {
  const { lang } = useApp();
  const de = lang === "de";
  const ref = useRef<HTMLDialogElement>(null);
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const remove = async () => {
    setBusy(true);
    setErr("");
    const r = await deleteMyAccount(true).catch(() => ({ ok: false, error: undefined }));
    if (!r.ok) {
      setBusy(false);
      return setErr(r.error === "admin"
        ? (de ? "Admin-Konten lassen sich hier nicht löschen." : "Admin accounts can’t be deleted here.")
        : de ? `Das hat nicht geklappt. Versuch es nochmals oder schreib an ${LEGAL.email}.` : `That didn’t work. Try again or write to ${LEGAL.email}.`);
    }
    // Auf diesem Gerät aufräumen: Benachrichtigungen, Login und gespeicherte Listen
    const sb = supabaseBrowser();
    if (sb) {
      await pushDisable(sb).catch(() => {});
      await sb.auth.signOut({ scope: "local" }).catch(() => {});
    }
    try {
      ["ze-favs", "ze-going", "ze-follows", "ze-prefs", "ze-remind-asked", "ze-tipp"].forEach((k) => localStorage.removeItem(k));
    } catch {}
    // Ganz neu laden, damit nichts vom alten Konto im Speicher bleibt
    window.location.replace("/");
  };

  return (
    <>
      <button className="linkbtn delAcc" onClick={() => { setSure(false); setErr(""); ref.current?.showModal(); }}>{de ? "Konto löschen" : "Delete account"}</button>
      <dialog ref={ref} className="box accPop" aria-labelledby="del-t" onCancel={(e) => busy && e.preventDefault()}>
        <div className="accIn">
          <h3 id="del-t">{de ? "Konto löschen?" : "Delete your account?"}</h3>
          <p>{de
            ? "Dein Konto, deine Merkliste, Zusagen, Freunde, Kommentare, Bewertungen, Fotos und Videos werden sofort und endgültig gelöscht."
            : "Your account, saved events, RSVPs, friends, comments, ratings, photos and videos are deleted immediately and for good."}</p>
          <label className="gmOk"><input type="checkbox" checked={sure} onChange={(e) => setSure(e.target.checked)} />
            <span>{de ? "Ja, alles löschen. Das lässt sich nicht rückgängig machen." : "Yes, delete everything. This can’t be undone."}</span></label>
          {err && <p className="note err" role="alert">{err}</p>}
          <button className="act pri" onClick={() => ref.current?.close()} disabled={busy}>{de ? "Konto behalten" : "Keep my account"}</button>
          <button className="act delGo" onClick={remove} disabled={!sure || busy}>{busy ? (de ? "Wird gelöscht…" : "Deleting…") : de ? "Endgültig löschen" : "Delete for good"}</button>
        </div>
      </dialog>
    </>
  );
}
