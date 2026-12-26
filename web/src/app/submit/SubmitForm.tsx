"use client";
import Link from "next/link";
import FlyerField from "@/components/FlyerField";
import { useActionState, useState } from "react";
import { useApp } from "@/components/Providers";
import { CATEGORIES, GENRES } from "@/lib/types";
import { submitEvent, type SubmitState } from "./actions";

const T = {
  de: {
    title: "Event einreichen", intro: "Du organisierst ein Event in Zürich für Leute zwischen 18 und 35? Reich es hier ein. Wir prüfen jedes Event, bevor es in der App erscheint.",
    you: "Über dich", name: "Dein Name", email: "E-Mail", org: "Veranstalter / Club", event: "Über das Event", cat: "Kategorie", etitle: "Titel",
    desc: "Beschreibung", date: "Datum", start: "Beginn", end: "Ende", venue: "Ort", vname: "Name der Location", vaddr: "Adresse",
    price: "Preis", priceHint: "z. B. CHF 20 oder Gratis", lineup: "Line-up", lineupHint: "Ein Act pro Zeile, z. B. „Amara – R&B“", genres: "Musikrichtung (bei Partys)",
    ticket: "Ticket-Link", insta: "Instagram", flyer: "Flyer", flyerHint: "Bild hochladen oder Link einfügen. Mit dem Einreichen erlaubst du uns, den Flyer in der App zu zeigen.", send: "Event einreichen", sending: "Wird gesendet…",
    ok: "Danke! Wir haben dein Event erhalten und melden uns per E-Mail, sobald es geprüft ist.", okOrg: "Danke! Dein Event ist eingereicht. Den Stand siehst du unter «Für Veranstalter».",
    errors: { demo: "Die App läuft im Demo-Modus ohne Datenbank. Einreichen ist erst nach der Einrichtung von Supabase möglich.", missing: "Bitte fülle alle Pflichtfelder aus.", email: "Bitte gib eine gültige E-Mail-Adresse an.", url: "Der Ticket-Link muss mit https:// beginnen.", flyer: "Der Flyer-Link muss mit https:// beginnen.", many: "Du hast heute schon viele Events eingereicht. Bitte versuch es morgen nochmals oder schreib uns.", db: "Speichern hat nicht geklappt. Bitte versuch es nochmals." },
  },
  en: {
    title: "Submit an event", intro: "Organising an event in Zürich for people aged 18 to 35? Submit it here. We review every event before it appears in the app.",
    you: "About you", name: "Your name", email: "Email", org: "Organizer / club", event: "About the event", cat: "Category", etitle: "Title",
    desc: "Description", date: "Date", start: "Start", end: "End", venue: "Venue", vname: "Venue name", vaddr: "Address",
    price: "Price", priceHint: "e.g. CHF 20 or Free", lineup: "Line-up", lineupHint: "One act per line, e.g. “Amara – R&B”", genres: "Music genre (for parties)",
    ticket: "Ticket link", insta: "Instagram", flyer: "Flyer", flyerHint: "Upload an image or paste a link. By submitting you allow us to show the flyer in the app.", send: "Submit event", sending: "Sending…",
    ok: "Thanks! We received your event and will email you once it has been reviewed.", okOrg: "Thanks! Your event has been submitted. You can follow its status under “For organisers”.",
    errors: { demo: "The app is running in demo mode without a database. Submitting works once Supabase is set up.", missing: "Please fill in all required fields.", email: "Please enter a valid email address.", url: "The ticket link must start with https://.", flyer: "The flyer link must start with https://.", many: "You have already submitted a lot of events today. Please try again tomorrow or email us.", db: "Saving failed. Please try again." },
  },
};

export default function SubmitForm({ account = null }: { account?: { slug: string; name: string; email: string } | null }) {
  const { lang, t: tt } = useApp();
  const t = T[lang];
  const [state, action, pending] = useActionState<SubmitState, FormData>(submitEvent, null);
  const [cat, setCat] = useState("party");

  if (state?.ok) return account ? <div className="note ok">{t.okOrg} <a href="/veranstalter">→</a></div> : <div className="note ok">{t.ok}</div>;
  return (
    <form action={action} className="form">
      <p style={{ margin: 0 }}>{t.intro}</p>
      {state?.error && <div className="note err" role="alert">{t.errors[state.error as keyof typeof t.errors] ?? t.errors.db}</div>}
      <div className="sec">{t.you}</div>
      <div className="two">
        <label>{t.name} *<input name="contact_name" required autoComplete="name" /></label>
        <label>{t.email} *<input name="contact_email" type="email" required autoComplete="email" defaultValue={account?.email ?? ""} /></label>
      </div>
      {account ? (
        <>
          <input type="hidden" name="organizer_slug" value={account.slug} />
          <input type="hidden" name="organizer_name" value={account.name} />
          <div className="note ok">{t.org}: <b>{account.name}</b> ✓</div>
        </>
      ) : (
        <label>{t.org} *<input name="organizer_name" required /></label>
      )}
      <div className="sec">{t.event}</div>
      <div className="two">
        <label>{t.cat} *
          <select name="category" value={cat} onChange={(e) => setCat(e.target.value)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{tt.cat[c]}</option>)}
          </select>
        </label>
        <label>{t.etitle} *<input name="title" required maxLength={140} /></label>
      </div>
      <label>{t.desc}<textarea name="description" maxLength={2000} /></label>
      <div className="two">
        <label>{t.date} *<input name="date" type="date" required /></label>
        <label>{t.start} *<input name="start_time" type="time" required /></label>
        <label>{t.end} *<input name="end_time" type="time" required /></label>
      </div>
      <div className="sec">{t.venue}</div>
      <div className="two">
        <label>{t.vname} *<input name="venue_name" required /></label>
        <label>{t.vaddr} *<input name="venue_address" required placeholder="Langstrasse 120, 8004 Zürich" /></label>
      </div>
      <div className="two">
        <label>{t.price} <small>{t.priceHint}</small><input name="price" /></label>
        <label>{t.ticket}<input name="ticket_url" type="url" placeholder="https://" /></label>
      </div>
      {(cat === "party" || cat === "concert") && (
        <label>{t.lineup} <small>{t.lineupHint}</small><textarea name="lineup" /></label>
      )}
      {cat === "party" && (
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend style={{ fontWeight: 600, marginBottom: 8 }}>{t.genres}</legend>
          <div className="wrap">
            {GENRES.map((g) => (
              <label key={g} className="chip" style={{ cursor: "pointer" }}>
                <input type="checkbox" name="genres" value={g} style={{ width: "auto", padding: 0 }} /> {g}
              </label>
            ))}
          </div>
        </fieldset>
      )}
      <label>{t.insta}<input name="instagram" placeholder="@" /></label>
      <FlyerField label={t.flyer} hint={t.flyerHint} />
      <label className="consent">
        <input type="checkbox" name="consent" value="1" required />
        <span>{lang === "en"
          ? <>I confirm the details are correct and that we may show the flyer and images. I accept the <Link href="/nutzungsbedingungen">terms of use</Link> and the <Link href="/datenschutz">privacy policy</Link>. *</>
          : <>Ich bestätige, dass die Angaben stimmen und Place to be Flyer und Bilder zeigen darf. Ich akzeptiere die <Link href="/nutzungsbedingungen">Nutzungsbedingungen</Link> und die <Link href="/datenschutz">Datenschutzerklärung</Link>. *</>}</span>
      </label>
      <button className="act pri" type="submit" disabled={pending}>{pending ? t.sending : t.send}</button>
    </form>
  );
}
