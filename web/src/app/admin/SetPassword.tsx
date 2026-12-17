"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Admin-Bereich: Passwort setzen, damit man sich auf dem Handy unter /admin/login anmelden kann. */
export default function SetPassword() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "error">("idle");
  const [msg, setMsg] = useState("");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return (setState("error"), setMsg("Mindestens 8 Zeichen."));
    if (pw !== pw2) return (setState("error"), setMsg("Die beiden Passwörter sind nicht gleich."));
    const sb = supabaseBrowser();
    if (!sb) return;
    setState("busy");
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) {
      setState("error");
      setMsg(/reauth|recent/i.test(error.message) ? "Aus Sicherheitsgründen bitte kurz ab- und wieder anmelden, dann nochmals." : `Hat nicht geklappt: ${error.message}`);
      return;
    }
    setPw("");
    setPw2("");
    setState("ok");
  };

  return (
    <details className="card" style={{ marginTop: 24 }}>
      <summary style={{ cursor: "pointer", fontWeight: 700 }}>🔑 Passwort fürs Handy</summary>
      <p className="meta" style={{ margin: "8px 0" }}>
        Mit einem Passwort kannst du dich auf jedem Gerät anmelden, auch in der App auf dem Home-Bildschirm: ganz unten auf der Startseite «Admin-Anmeldung» antippen.
      </p>
      {state === "ok" ? (
        <div className="note ok">Passwort gespeichert. Du kannst dich jetzt auf dem Handy mit E-Mail und Passwort anmelden.</div>
      ) : (
        <form className="form" onSubmit={save}>
          {state === "error" && <div className="note err" role="alert">{msg}</div>}
          <label>Neues Passwort<input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" minLength={8} required /></label>
          <label>Nochmals<input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" minLength={8} required /></label>
          <button className="act pri" disabled={state === "busy"}>Passwort speichern</button>
        </form>
      )}
    </details>
  );
}
