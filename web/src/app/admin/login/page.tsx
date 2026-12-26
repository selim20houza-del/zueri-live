"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Header from "@/components/Header";
import { useApp } from "@/components/Providers";
import { supabaseBrowser } from "@/lib/supabase/client";

// Admin-Anmeldung mit E-Mail und Passwort. Funktioniert auch in der App auf dem Home-Bildschirm,
// wo ein Login-Link aus dem E-Mail-Programm in Safari statt in der App landen würde.
export default function AdminLoginPage() {
  const { userId, isAdmin } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "wrong" | "linkSent" | "error">("idle");

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) return setState("error");
    setState("busy");
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return setState("wrong");
    router.push("/admin");
    router.refresh();
  };

  const sendLink = async () => {
    const sb = supabaseBrowser();
    if (!sb || !email.trim()) return setState("error");
    setState("busy");
    const { error } = await sb.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/callback`, shouldCreateUser: false },
    });
    setState(error ? "error" : "linkSent");
  };

  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>Admin-Anmeldung</h2>
        {userId && isAdmin ? (
          <>
            <div className="note ok">Du bist als Admin angemeldet.</div>
            <p><Link className="act pri" href="/admin">Zum Admin-Bereich</Link></p>
          </>
        ) : (
          <>
            {userId && <div className="note err" role="alert">Dieses Konto ist kein Admin. Melde dich mit deinem Admin-Konto an.</div>}
            <form className="form" onSubmit={login}>
              {state === "wrong" && <div className="note err" role="alert">E-Mail oder Passwort stimmt nicht.</div>}
              {state === "error" && <div className="note err" role="alert">Das hat nicht geklappt. Bitte versuch es nochmals.</div>}
              <label>E-Mail<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" inputMode="email" /></label>
              <label>Passwort<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
              <button className="act pri" disabled={state === "busy"}>Anmelden</button>
            </form>
            <p className="meta" style={{ marginTop: 20 }}>
              Noch kein Passwort? Melde dich einmal mit einem Login-Link an und setz dann im Admin-Bereich unter «Passwort fürs Handy» ein Passwort.
            </p>
            {state === "linkSent" ? (
              <div className="note ok">Login-Link ist unterwegs. Öffne ihn auf diesem Gerät.</div>
            ) : (
              <button className="act" onClick={sendLink} disabled={state === "busy" || !email.trim()}>Login-Link an diese E-Mail senden</button>
            )}
          </>
        )}
      </main>
    </>
  );
}
