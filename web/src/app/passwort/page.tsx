"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Header from "@/components/Header";
import { useApp } from "@/components/Providers";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Neues Passwort setzen (nach «Passwort vergessen» oder um zum Login-Link ein Passwort hinzuzufügen) */
export default function PasswordPage() {
  const { lang, userId } = useApp();
  const router = useRouter();
  const de = lang === "de";
  const [pw, setPw] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "ok" | "error">("idle");

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) return setState("error");
    setState("busy");
    const { error } = await sb.auth.updateUser({ password: pw });
    setState(error ? "error" : "ok");
    if (!error) setTimeout(() => router.push("/profil"), 1200);
  };

  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>{de ? "Neues Passwort" : "New password"}</h2>
        {!userId ? (
          <p className="note">{de ? "Dafür musst du angemeldet sein. " : "You need to be logged in. "}<Link href="/login">{de ? "Zum Login" : "Log in"}</Link></p>
        ) : state === "ok" ? (
          <div className="note ok">{de ? "Gespeichert. Ab jetzt meldest du dich mit E-Mail und Passwort an." : "Saved. From now on log in with email and password."}</div>
        ) : (
          <form className="form" onSubmit={save}>
            {state === "error" && <div className="note err" role="alert">{de ? "Das hat nicht geklappt. Nimm mindestens 8 Zeichen und versuch es nochmals." : "That didn’t work. Use at least 8 characters and try again."}</div>}
            <label>{de ? "Passwort" : "Password"}
              <input type="password" required minLength={8} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" />
              <small>{de ? "Mindestens 8 Zeichen." : "At least 8 characters."}</small>
            </label>
            <button className="act pri" disabled={state === "busy"}>{de ? "Speichern" : "Save"}</button>
          </form>
        )}
      </main>
    </>
  );
}
