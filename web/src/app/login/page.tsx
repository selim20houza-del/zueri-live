"use client";
import { useState } from "react";
import Header from "@/components/Header";
import { useApp } from "@/components/Providers";
import { supabaseBrowser } from "@/lib/supabase/client";

export default function LoginPage() {
  const { lang } = useApp();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const de = lang === "de";

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) return setState("error");
    setState("sending");
    // Von einer Einladung gekommen? Nach dem Login dorthin zurück (siehe auth/callback)
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && /^\/(f|c)\/[a-z0-9]{6,16}$/.test(next)) document.cookie = `next=${next}; path=/; max-age=3600; samesite=lax`;
    const { error } = await sb.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    setState(error ? "error" : "sent");
  };

  return (
    <>
      <Header />
      <div className="page dbody">
        <h2>{de ? "Anmelden" : "Log in"}</h2>
        <p>{de
          ? "Mit einem Konto bleiben deine Merkliste, deine Zusagen und wem du folgst auf allen Geräten gespeichert. Wir schicken dir einen Login-Link per E-Mail, ein Passwort brauchst du nicht."
          : "With an account your saved events, RSVPs and follows stay with you on every device. We email you a login link, no password needed."}</p>
        {state === "sent" ? (
          <div className="note ok">{de ? "Check deine E-Mails und tippe auf den Link." : "Check your email and tap the link."}</div>
        ) : (
          <form className="form" onSubmit={send}>
            {state === "error" && <div className="note err" role="alert">{de ? "Das hat nicht geklappt. Bitte versuch es nochmals." : "That didn’t work. Please try again."}</div>}
            <label>E-Mail<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            <button className="act pri" disabled={state === "sending"}>{de ? "Login-Link senden" : "Send login link"}</button>
          </form>
        )}
      </div>
    </>
  );
}
