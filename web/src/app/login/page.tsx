"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import Header from "@/components/Header";
import { useApp } from "@/components/Providers";
import { usernameFree } from "@/lib/follow";
import { LEGAL } from "@/lib/legal";
import { safeNext } from "@/lib/next-path";
import { supabaseBrowser } from "@/lib/supabase/client";

type Mode = "login" | "signup" | "link" | "reset";
type State = "idle" | "busy" | "sent" | "error" | "unconfirmed" | "wrong" | "exists" | "taken" | "format" | "weak" | "linkbad" | "limit";

/** Anmelden und Konto erstellen: mit Passwort (Bestätigungs-Mail bei der Registrierung) oder mit Login-Link */
export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const { lang } = useApp();
  const q = useSearchParams();
  const router = useRouter();
  const de = lang === "de";
  // ?neu=1 öffnet direkt «Konto erstellen», ?fehler=link zeigt, dass ein Link nicht mehr gilt
  const [mode, setMode] = useState<Mode>(q.get("neu") ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [newsletter, setNewsletter] = useState(false);
  const [state, setState] = useState<State>(q.get("fehler") === "link" ? "linkbad" : "idle");
  const next = safeNext(q.get("next"));

  // Von einer Einladung gekommen? Nach dem Login per Mail-Link dorthin zurück (siehe auth/callback)
  useEffect(() => {
    if (next !== "/") document.cookie = `next=${next}; path=/; max-age=3600; samesite=lax`;
  }, [next]);

  const go = (m: Mode) => {
    setMode(m);
    setState("idle");
  };
  const redirect = `${typeof window === "undefined" ? "" : window.location.origin}/auth/callback`;
  const fail = (e: { message?: string; code?: string; status?: number } | null): State => {
    const msg = `${e?.code ?? ""} ${e?.message ?? ""}`.toLowerCase();
    if (msg.includes("not_confirmed") || msg.includes("not confirmed")) return "unconfirmed";
    if (msg.includes("invalid_credentials") || msg.includes("invalid login")) return "wrong";
    if (msg.includes("already") || msg.includes("exists")) return "exists";
    if (msg.includes("weak") || msg.includes("password should")) return "weak";
    if (e?.status === 429 || msg.includes("rate")) return "limit";
    return "error";
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sb = supabaseBrowser();
    if (!sb) return setState("error");
    setState("busy");

    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) return setState(fail(error));
      router.push(next);
      router.refresh();
      return;
    }

    if (mode === "signup") {
      const u = username.trim().replace(/^@/, "").toLowerCase();
      const free = await usernameFree(u);
      if (!free.ok) return setState(free.error === "taken" ? "taken" : "format");
      // Nach dem Bestätigen: Willkommens-Seite (oder zurück zur Einladung)
      if (next === "/") document.cookie = "next=/willkommen; path=/; max-age=86400; samesite=lax";
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: redirect, data: { name: name.trim(), username: u, newsletter, lang } },
      });
      if (error) return setState(fail(error));
      // Supabase verrät aus Datenschutzgründen nicht direkt, ob es die Adresse schon gibt:
      // dann kommt ein Konto ohne «identities» zurück.
      if (data.user && data.user.identities?.length === 0) return setState("exists");
      // Ist die Bestätigung in Supabase ausgeschaltet, ist man sofort angemeldet
      if (data.session) {
        router.push(next === "/" ? "/willkommen" : next);
        router.refresh();
        return;
      }
      return setState("sent");
    }

    if (mode === "reset") {
      document.cookie = "next=/passwort; path=/; max-age=3600; samesite=lax";
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: redirect });
      return setState(error ? fail(error) : "sent");
    }

    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: redirect, shouldCreateUser: true } });
    setState(error ? fail(error) : "sent");
  };

  const resend = async () => {
    const sb = supabaseBrowser();
    if (!sb) return;
    setState("busy");
    const { error } = await sb.auth.resend({ type: "signup", email, options: { emailRedirectTo: redirect } });
    setState(error ? fail(error) : "sent");
  };

  const title = { login: de ? "Anmelden" : "Log in", signup: de ? "Konto erstellen" : "Create account", link: de ? "Login-Link" : "Login link", reset: de ? "Passwort vergessen" : "Forgot password" }[mode];
  const errText: Partial<Record<State, string>> = {
    error: de ? "Das hat nicht geklappt. Bitte versuch es nochmals." : "That didn’t work. Please try again.",
    wrong: de ? "E-Mail oder Passwort stimmt nicht." : "Wrong email or password.",
    exists: de ? "Mit dieser E-Mail gibt es schon ein Konto. Melde dich an oder setze das Passwort zurück." : "There’s already an account with this email. Log in or reset your password.",
    taken: de ? "Dieser Benutzername ist schon vergeben." : "This username is taken.",
    format: de ? "Benutzername: 3 bis 20 Zeichen, nur a–z, 0–9, Punkt und Unterstrich." : "Username: 3 to 20 characters, only a–z, 0–9, dot and underscore.",
    weak: de ? "Das Passwort ist zu schwach. Nimm mindestens 8 Zeichen." : "Password too weak. Use at least 8 characters.",
    linkbad: de ? "Der Link ist abgelaufen oder wurde schon benutzt. Melde dich an oder lass dir einen neuen schicken." : "The link has expired or was already used. Log in or request a new one.",
    limit: de ? "Zu viele Versuche. Warte ein paar Minuten und versuch es dann nochmals." : "Too many attempts. Wait a few minutes and try again.",
  };
  const sentText = {
    signup: de ? <>Fast geschafft! Wir haben dir eine <b>Bestätigungs-Mail</b> an <b>{email}</b> geschickt. Tippe auf den Link darin, dann ist dein Konto aktiv. Nichts bekommen? Schau im Spam-Ordner nach.</> : <>Almost done! We sent a <b>confirmation email</b> to <b>{email}</b>. Tap the link in it to activate your account. Nothing there? Check your spam folder.</>,
    link: de ? "Check deine E-Mails und tippe auf den Link." : "Check your email and tap the link.",
    reset: de ? "Wir haben dir einen Link geschickt, mit dem du ein neues Passwort setzen kannst." : "We sent you a link to set a new password.",
    login: "",
  }[mode];

  return (
    <>
      <Header />
      <main className="page dbody">
        <h2>{title}</h2>
        {(mode === "login" || mode === "signup") && (
          <div className="lang authTabs" role="group">
            <button type="button" aria-pressed={mode === "login"} onClick={() => go("login")}>{de ? "Anmelden" : "Log in"}</button>
            <button type="button" aria-pressed={mode === "signup"} onClick={() => go("signup")}>{de ? "Konto erstellen" : "Sign up"}</button>
          </div>
        )}
        {mode === "signup" && state !== "sent" && <p>{de
          ? "Mit einem Konto bleiben Merkliste und Zusagen auf allen Geräten gespeichert, und du kannst Freunden folgen und sehen, wohin sie gehen."
          : "With an account your saved events and RSVPs stay on every device, and you can follow friends and see where they’re going."}</p>}
        {mode === "link" && state !== "sent" && <p>{de ? "Wir schicken dir einen Login-Link per E-Mail, ein Passwort brauchst du dafür nicht." : "We email you a login link, no password needed."}</p>}

        {state === "sent" ? (
          <>
            <div className="note ok">{sentText}</div>
            {mode === "signup" && <button className="linkbtn" onClick={resend}>{de ? "Mail nochmals schicken" : "Resend email"}</button>}
          </>
        ) : (
          <form className="form" onSubmit={submit}>
            {errText[state] && <div className="note err" role="alert">{errText[state]}</div>}
            {state === "wrong" && (
              <div className="authHelp">
                <span>{de ? "Hast du dich bisher mit einem Login-Link angemeldet? Dann hat dein Konto noch kein Passwort." : "Did you log in with an email link so far? Then your account has no password yet."}</span>
                <button type="button" className="act" onClick={() => go("link")}>{de ? "Login-Link schicken" : "Send login link"}</button>
                <button type="button" className="act" onClick={() => go("reset")}>{de ? "Passwort setzen" : "Set a password"}</button>
              </div>
            )}
            {state === "unconfirmed" && (
              <div className="note err" role="alert">
                {de ? "Du hast deine E-Mail noch nicht bestätigt. " : "You haven’t confirmed your email yet. "}
                <button type="button" className="linkbtn" onClick={resend}>{de ? "Bestätigungs-Mail nochmals schicken" : "Resend confirmation email"}</button>
              </div>
            )}
            {mode === "signup" && (
              <>
                <label>{de ? "Dein Name" : "Your name"}
                  <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={30} autoComplete="given-name" placeholder={de ? "z. B. Lena" : "e.g. Lena"} />
                </label>
                <label>{de ? "Benutzername" : "Username"}
                  <input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} required minLength={3} maxLength={21} pattern="@?[a-z0-9][a-z0-9._]{2,19}" autoCapitalize="none" autoCorrect="off" spellCheck={false} placeholder="lena.zh" />
                  <small>{de ? "Damit dich Freunde finden und dir folgen können." : "So friends can find and follow you."}</small>
                </label>
              </>
            )}
            <label>{de ? "E-Mail" : "Email"}<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            {(mode === "login" || mode === "signup") && (
              <label>{de ? "Passwort" : "Password"}
                <input type="password" required minLength={mode === "signup" ? 8 : 1} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
                {mode === "signup" && <small>{de ? "Mindestens 8 Zeichen." : "At least 8 characters."}</small>}
              </label>
            )}
            {mode === "signup" && (
              <label className="consent">
                <input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} />
                <span>{de ? "Ja, schickt mir ab und zu die besten Events per E-Mail. Abmelden geht jederzeit im Profil." : "Yes, send me the best events by email now and then. Unsubscribe any time in your profile."}</span>
              </label>
            )}
            <button className="act pri" disabled={state === "busy"}>
              {{ login: de ? "Anmelden" : "Log in", signup: de ? "Konto erstellen" : "Create account", link: de ? "Login-Link senden" : "Send login link", reset: de ? "Link senden" : "Send link" }[mode]}
            </button>
            {mode !== "reset" && <p className="legalHint">{de
              ? <>Mit dem Konto akzeptierst du die <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link> und bestätigst, dass du mindestens {LEGAL.minAge} bist. Wie wir mit deinen Daten umgehen, steht in der <Link href="/datenschutz">Datenschutzerklärung</Link>.</>
              : <>By using an account you accept the <Link href="/nutzungsbedingungen">terms of use</Link> and confirm you are at least {LEGAL.minAge}. See our <Link href="/datenschutz">privacy policy</Link> for how we handle your data.</>}</p>}
          </form>
        )}

        <div className="authMore">
          {mode === "login" && <button className="linkbtn" onClick={() => go("reset")}>{de ? "Passwort vergessen?" : "Forgot password?"}</button>}
          {mode === "login" && <button className="linkbtn" onClick={() => go("link")}>{de ? "Ohne Passwort: Login-Link per E-Mail" : "No password: email me a login link"}</button>}
          {(mode === "link" || mode === "reset") && <button className="linkbtn" onClick={() => go("login")}>{de ? "Zurück zum Anmelden" : "Back to log in"}</button>}
        </div>
      </main>
    </>
  );
}
