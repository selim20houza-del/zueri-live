"use client";
import { useActionState, useState } from "react";
import { useApp } from "@/components/Providers";
import { requestOrganizerAccount, type ReqState } from "./actions";

const T = {
  de: {
    kind: "Profil für", kOrg: "Club / Label / Veranstalter", kArt: "DJ / Artist / Band", orgName: "Name des Clubs oder Labels", artName: "Dein DJ- oder Künstlername",
    org: "Club / Label / Veranstalter", name: "Dein Name", email: "E-Mail", proof: "Nachweis", proofH: "Instagram, SoundCloud oder Webseite, auf der man sieht, dass du es bist",
    msg: "Nachricht (freiwillig)", send: "Konto beantragen", sending: "Wird gesendet…",
    ok: "Danke! Wir prüfen deine Anfrage und schalten dein Konto frei. Das dauert meistens 1 bis 2 Tage.",
    err: { demo: "Demo-Modus ohne Datenbank.", login: "Bitte zuerst anmelden.", missing: "Bitte fülle alle Pflichtfelder aus.", email: "Bitte gib eine gültige E-Mail-Adresse an.", pending: "Du hast schon eine offene Anfrage. Wir melden uns bald.", db: "Speichern hat nicht geklappt. Bitte versuch es nochmals." },
  },
  en: {
    kind: "Profile for", kOrg: "Club / label / organiser", kArt: "DJ / artist / band", orgName: "Name of the club or label", artName: "Your DJ or artist name",
    org: "Club / label / organiser", name: "Your name", email: "Email", proof: "Proof", proofH: "Instagram, SoundCloud or website that shows it’s you",
    msg: "Message (optional)", send: "Request account", sending: "Sending…",
    ok: "Thanks! We’ll review your request and activate your account, usually within 1 to 2 days.",
    err: { demo: "Demo mode without database.", login: "Please log in first.", missing: "Please fill in all required fields.", email: "Please enter a valid email address.", pending: "You already have an open request. We’ll get back to you soon.", db: "Saving failed. Please try again." },
  },
};

export default function RequestForm({ email }: { email: string }) {
  const { lang } = useApp();
  const t = T[lang];
  const [state, action, pending] = useActionState<ReqState, FormData>(requestOrganizerAccount, null);
  const [kind, setKind] = useState<"organizer" | "artist">("organizer");
  if (state?.ok) return <div className="note ok">{t.ok}</div>;
  return (
    <form action={action} className="form">
      {state?.error && <div className="note err" role="alert">{t.err[state.error]}</div>}
      <div className="lang kindPick" role="radiogroup" aria-label={t.kind}>
        <button type="button" role="radio" aria-checked={kind === "organizer"} onClick={() => setKind("organizer")}>{t.kOrg}</button>
        <button type="button" role="radio" aria-checked={kind === "artist"} onClick={() => setKind("artist")}>{t.kArt}</button>
      </div>
      <input type="hidden" name="kind" value={kind} />
      <label>{kind === "artist" ? t.artName : t.orgName} *<input name="org_name" required maxLength={120} /></label>
      <div className="two">
        <label>{t.name} *<input name="contact_name" required maxLength={120} autoComplete="name" /></label>
        <label>{t.email} *<input name="contact_email" type="email" required defaultValue={email} autoComplete="email" /></label>
      </div>
      <label>{t.proof} * <small>{t.proofH}</small><input name="proof" required maxLength={300} placeholder="instagram.com/… / soundcloud.com/… / https://…" /></label>
      <label>{t.msg}<textarea name="message" maxLength={1000} /></label>
      <button className="act pri" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}
