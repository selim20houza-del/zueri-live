"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getMyAccount } from "@/lib/follow";
import { pushTippSet } from "@/lib/push";
import { supabaseBrowser } from "@/lib/supabase/client";
import { hasSupabase } from "@/lib/supabase/env";
import { Chev, UserI } from "./Icons";
import DeleteAccount from "./DeleteAccount";
import LegalLinks from "./LegalLinks";
import Onboarding from "./Onboarding";
import { PastToRate } from "./Feedback";
import { NewsletterSwitch } from "./Follow";
import { useApp } from "./Providers";

/** Profil-Seite: Konto, eigene Zahlen, Einstellungen und Links für Veranstalter und Team */
export default function ProfileView() {
  const { t, lang, userId, isAdmin, favs, going, follows, prefs, push, setPush, toast } = useApp();
  const router = useRouter();
  const de = lang === "de";
  const [email, setEmail] = useState<string | null>(null);
  const [onb, setOnb] = useState(false);
  const [acc, setAcc] = useState<Awaited<ReturnType<typeof getMyAccount>>>(null);
  // Wochen-Tipp (Donnerstag): standardmässig an, sobald Benachrichtigungen an sind
  const [tipp, setTipp] = useState(() => {
    try {
      return typeof window === "undefined" || localStorage.getItem("ze-tipp") !== "0";
    } catch {
      return true;
    }
  });
  const flipTipp = async () => {
    const sb = supabaseBrowser();
    if (!sb) return;
    const next = !tipp;
    try {
      await pushTippSet(sb, next);
      setTipp(next);
      localStorage.setItem("ze-tipp", next ? "1" : "0");
    } catch {
      toast(t.pushErr);
    }
  };

  useEffect(() => {
    if (!userId) return;
    const sb = supabaseBrowser();
    if (sb) sb.auth.getSession().then((r: { data: { session: { user: { email?: string } } | null } }) => setEmail(r.data.session?.user.email ?? null));
    getMyAccount().then(setAcc).catch(() => {});
  }, [userId]);

  const setLang = (l: string) => {
    document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
    router.refresh();
  };
  const logout = async () => {
    await supabaseBrowser()?.auth.signOut();
    router.refresh();
  };

  const interests = prefs ? [...prefs.cats.map((c) => t.cat[c]), ...prefs.genres].join(", ") : "";
  const stats: [number, string, string | null][] = [
    [favs.size, t.fav, "/entdecken?tag=fav"],
    [going.size, de ? "Ich gehe hin" : "Going", "/entdecken?tag=fav"],
    acc
      ? [acc.followers, de ? "Follower" : "Followers", "/freunde"]
      : [follows.size, de ? "Folge ich" : "Following", null],
  ];

  return (
    <main className="page dbody pf">
      <div className="pfHead">
        <span className="pfAva" aria-hidden="true">{email ? email[0].toUpperCase() : <UserI />}</span>
        <div>
          <h2>{de ? "Dein Profil" : "Your profile"}</h2>
          <p>{userId ? (email ?? (de ? "Angemeldet" : "Logged in")) : de ? "Nicht angemeldet" : "Not logged in"}</p>
          {acc?.username && <p><Link href={`/u/${acc.username}`}>@{acc.username}</Link> · {acc.following} {de ? "folge ich" : "following"}</p>}
        </div>
      </div>

      <div className="pfStats">
        {stats.map(([n, label, href]) =>
          href ? (
            <Link key={label} href={href}><b>{n}</b>{label}</Link>
          ) : (
            <div key={label}><b>{n}</b>{label}</div>
          ),
        )}
      </div>

      {hasSupabase && !userId && (
        <div className="card pfLogin">
          <b>{de ? "Alles auf jedem Gerät" : "Everything on every device"}</b>
          <span>{de
            ? "Mit einem Konto bleiben Merkliste, Zusagen und wem du folgst gespeichert, auch wenn du das Handy wechselst."
            : "With an account your saved events, RSVPs and follows stay with you, even on a new phone."}</span>
          <Link href="/login?neu=1" className="act pri">{de ? "Konto erstellen" : "Create account"}</Link>
          <Link href="/login" className="act">{t.login}</Link>
        </div>
      )}

      {hasSupabase && (
        <>
          <h3 className="pfH">{de ? "Freunde & Crews" : "Friends & crews"}</h3>
          <div className="pfList">
            <Link href="/freunde">
              <span><b>{de ? "Freunde & Folgen" : "Friends & following"}</b><small>{de ? "Leute finden, folgen und sehen, wohin sie gehen" : "Find people, follow them, see where they go"}</small></span>
              <Chev />
            </Link>
            <Link href="/crews">
              <span><b>Crews</b><small>{de ? "Zusammen planen und abstimmen, wer mitkommt" : "Plan together and vote on who’s in"}</small></span>
              <Chev />
            </Link>
          </div>
        </>
      )}

      <PastToRate />

      <h3 className="pfH">{de ? "Einstellungen" : "Settings"}</h3>
      <div className="pfList">
        <button onClick={() => setOnb(true)}>
          <span><b>{de ? "Meine Interessen" : "My interests"}</b><small>{interests || (de ? "Noch nichts ausgewählt" : "Nothing selected yet")}</small></span>
          <Chev />
        </button>
        <div className="pfRow">
          <b>{de ? "Sprache" : "Language"}</b>
          <div className="lang" role="group" aria-label="Sprache / Language">
            <button aria-pressed={lang === "de"} onClick={() => setLang("de")}>DE</button>
            <button aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
          </div>
        </div>
        {push !== "unsupported" && (
          <button onClick={() => setPush(push !== "on")} aria-pressed={push === "on"}>
            <span><b>{de ? "Benachrichtigungen" : "Notifications"}</b><small>{push === "on" ? t.pushOn : push === "denied" ? (de ? "Im Browser blockiert" : "Blocked in the browser") : t.pushOff}</small></span>
            <span className="pfSw" data-on={push === "on" ? "1" : "0"} aria-hidden="true" />
          </button>
        )}
        {push === "on" && (
          <button onClick={flipTipp} aria-pressed={tipp}>
            <span><b>{t.tipPush}</b><small>{t.tipPushS}</small></span>
            <span className="pfSw" data-on={tipp ? "1" : "0"} aria-hidden="true" />
          </button>
        )}
        {acc && <NewsletterSwitch on={acc.newsletter} />}
        {userId && (
          <Link href="/passwort">
            <span><b>{de ? "Passwort ändern" : "Change password"}</b></span>
            <Chev />
          </Link>
        )}
        <Link href="/wochen-tipp">
          <span><b>🔥 {t.tipT}</b><small>{t.tipS}</small></span>
          <Chev />
        </Link>
      </div>

      <h3 className="pfH">{de ? "Für Veranstalter" : "For organisers"}</h3>
      <div className="pfList">
        <Link href="/submit">
          <span><b>{t.submit}</b><small>{de ? "Dein Event kommt nach kurzer Prüfung auf die Karte" : "Your event goes on the map after a quick check"}</small></span>
          <Chev />
        </Link>
        <Link href="/veranstalter">
          <span><b>{de ? "Eigenes Profil (Club oder DJ)" : "Your own profile (club or DJ)"}</b><small>{de ? "Beantragen, wir geben es frei" : "Request it, we approve it"}</small></span>
          <Chev />
        </Link>
      </div>

      {isAdmin && (
        <>
          <h3 className="pfH">Team</h3>
          <div className="pfList">
            <Link href="/admin"><span><b>{de ? "Admin-Bereich" : "Admin area"}</b></span><Chev /></Link>
            <Link href="/admin/buero"><span><b>Büro</b></span><Chev /></Link>
            <Link href="/admin/marketing"><span><b>Marketing-Plan</b></span><Chev /></Link>
          </div>
        </>
      )}

      {userId && <button className="act pfOut" onClick={logout}>{t.logout}</button>}
      {userId && !isAdmin && <DeleteAccount />}
      {hasSupabase && !isAdmin && <p className="foot"><Link href="/admin/login">{de ? "Admin-Anmeldung" : "Admin login"}</Link></p>}

      <LegalLinks />

      {onb && <Onboarding onDone={() => setOnb(false)} />}
    </main>
  );
}
