"use client";
import { useActionState } from "react";
import { useApp } from "@/components/Providers";
import { requestOrganizerAccount, type ReqState } from "./actions";

const T = {
  de: {
    org: "Club / Label / Veranstalter", name: "Dein Name", email: "E-Mail", proof: "Nachweis", proofH: "Instagram oder Webseite, auf der man sieht, dass du dazugehörst",
    msg: "Nachricht (freiwillig)", send: "Konto beantragen", sending: "Wird gesendet…",
    ok: "Danke! Wir prüfen deine Anfrage und schalten dein Konto frei. Das dauert meistens 1 bis 2 Tage.",
    err: { demo: "Demo-Modus ohne Datenbank.", login: "Bitte zuerst anmelden.", missing: "Bitte fülle alle Pflichtfelder aus.", email: "Bitte gib eine gültige E-Mail-Adresse an.", pending: "Du hast schon eine offene Anfrage. Wir melden uns bald.", db: "Speichern hat nicht geklappt. Bitte versuch es nochmals." },
  },
  en: {
    org: "Club / label / organiser", name: "Your name", email: "Email", proof: "Proof", proofH: "Instagram or website that shows you belong to it",
    msg: "Message (optional)", send: "Request account", sending: "Sending…",
    ok: "Thanks! We’ll review your request and activate your account, usually within 1 to 2 days.",
    err: { demo: "Demo mode without database.", login: "Please log in first.", missing: "Please fill in all required fields.", email: "Please enter a valid email address.", pending: "You already have an open request. We’ll get back to you soon.", db: "Saving failed. Please try again." },
  },
};

export default function RequestForm({ email }: { email: string }) {
  const { lang } = useApp();
  const t = T[lang];
  const [state, action, pending] = useActionState<ReqState, FormData>(requestOrganizerAccount, null);
  if (state?.ok) return <div className="note ok">{t.ok}</div>;
  return (
    <form action={action} className="form">
      {state?.error && <div className="note err" role="alert">{t.err[state.error]}</div>}
      <label>{t.org} *<input name="org_name" required maxLength={120} /></label>
      <div className="two">
        <label>{t.name} *<input name="contact_name" required maxLength={120} autoComplete="name" /></label>
        <label>{t.email} *<input name="contact_email" type="email" required defaultValue={email} autoComplete="email" /></label>
      </div>
      <label>{t.proof} * <small>{t.proofH}</small><input name="proof" required maxLength={300} placeholder="instagram.com/… / https://…" /></label>
      <label>{t.msg}<textarea name="message" maxLength={1000} /></label>
      <button className="act pri" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}
