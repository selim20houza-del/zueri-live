import Link from "next/link";
import { LEGAL } from "@/lib/legal";
import { Operator } from "./LegalPage";

/*
 * Englische Übersetzungen der Rechtstexte. Verbindlich ist der deutsche Text in app/impressum, app/datenschutz
 * und app/nutzungsbedingungen: Wer dort etwas ändert, ändert es auch hier.
 */

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const mail = <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>;

export function ImpressumEn() {
  return (
    <>
      <h3>Operator of the web app “Place to be”</h3>
      <Operator en />
      <p>Web app: <a href={`https://${LEGAL.website}`}>{LEGAL.website}</a></p>
      {LEGAL.uid && <p>Company identification number (UID): {LEGAL.uid}</p>}

      <h3>Responsible for the content</h3>
      <p>{LEGAL.operator}, address as above.</p>

      <h3>Event information</h3>
      <p>
        We collect information about public events in Zurich from publicly accessible sources (such as the websites and
        social media profiles of clubs and organisers) or receive it directly from organisers. We check it carefully but
        cannot guarantee that the date, time, line-up, price, age limit or other details are correct or up to date. The
        organiser’s own information always prevails. Each organiser is solely responsible for their event.
      </p>
      <p>
        Details such as the “Hot ranking”, the expected crowd or the typical age of the audience are our own estimate and
        not statements of fact.
      </p>

      <h3>Links to other websites</h3>
      <p>
        The app links to third-party websites, for example for tickets, directions or Instagram. Their operators alone are
        responsible for their content.
      </p>

      <h3>Copyright</h3>
      <p>
        The texts, design and logo of Place to be belong to the operator. Flyers, photos and event logos belong to the
        respective organisers or photographers. If you want an image removed, let us know via{" "}
        <Link href="/melden?typ=flyer">Report</Link> or at {mail}. We remove it once we have received your report.
      </p>
      <p>
        Map data: © <a href="https://www.openstreetmap.org/copyright" {...ext}>OpenStreetMap</a> contributors, map tiles
        by <a href="https://openfreemap.org" {...ext}>OpenFreeMap</a>.
      </p>
    </>
  );
}

export function PrivacyEn() {
  return (
    <>
      <p>
        Here we explain which personal data we process in the “Place to be” web app, what for and for how long. We follow the
        Swiss Data Protection Act (FADP) and, where applicable, the European General Data Protection Regulation (GDPR). In
        short: we collect as little as possible, do not sell data and do not use advertising or tracking tools.
      </p>

      <h3>1. Controller</h3>
      <Operator en />
      <p>For all questions about data protection and your rights (see section 9), contact us at {mail}.</p>

      <h3>2. If you only browse the app</h3>
      <p>
        You can view all events without an account. Our hosting provider then processes technically necessary data such as
        your IP address, the time, the page requested, your browser and your device (server logs). We need this so that the
        app works and stays secure. It is deleted automatically after a short time.
      </p>
      <p>
        For the map, your browser loads map tiles from OpenFreeMap, which can see your IP address. We load fonts from our own
        server, not from Google.
      </p>

      <h3>3. What is stored on your device</h3>
      <p>We only use technically necessary cookies and browser storage, no advertising or analytics cookies:</p>
      <ul>
        <li><b>Language</b> (cookie “lang”, 1 year)</li>
        <li><b>Login</b> (Supabase cookies, while you are logged in)</li>
        <li><b>Invite link</b> (cookie “next”, 1 hour, so that a friend or crew invite works after you log in)</li>
        <li><b>Saved events, RSVPs, interests and age</b> without an account only locally in your browser (localStorage)</li>
        <li><b>Account hint</b> (localStorage: when you dismissed it, so that it does not reappear for 7 days)</li>
      </ul>
      <p>You can delete this data in your browser at any time.</p>

      <h3>4. Account</h3>
      <p>
        For an account you need an email address and a password (or you log in with a login link). When you sign up, we send
        you a confirmation email. We only store the password in encrypted form (as a hash); nobody on our side can read it.
        With an account we store: email, name, username, saved events, “I’m going”, who you follow and who follows you, your
        interests (categories, music genres) and, if you provide it, your age group. We use the age group only to suggest
        suitable events. You can add your Instagram name voluntarily.
      </p>
      <p>
        Following: logged-in users can find you by name or username and see your name, your username and your number of
        followers on your profile page. Only friends, meaning people you follow and who follow you back, can see which events
        you marked “I’m going”. Nobody but us can see your saved events and your email address.
      </p>
      <p>You only receive news by email if you tick the box. You can unsubscribe in your profile at any time.</p>
      <p>You may create an account from the age of {LEGAL.minAge}.</p>

      <h3>5. Friends, crews and what others see</h3>
      <p>
        If you add friends via your invite link or join a crew, these people see your display name, your Instagram name (if
        provided) and which events you marked “I’m going” or voted on in the crew. Strangers do not see this.
      </p>
      <p>
        <b>Publicly visible</b> to all visitors of the app are: your comments (with display name and Instagram name), the
        average of all ratings of an event (not your individual rating with your name) and photos and videos you uploaded
        and we approved (credited with your Instagram name, if provided).
      </p>

      <h3>6. Photos and videos from guests</h3>
      <p>
        You can upload photos and videos of events. They only become visible once we have checked and approved them. We
        delete rejected files. Other people may be recognisable in pictures. So only upload recordings that the people
        shown have agreed to (see the terms of use). If you appear in a picture and do not want that, write to us at {mail}{" "}
        with the link to the event. We remove the picture as quickly as possible.
      </p>

      <h3>7. Notifications (push)</h3>
      <p>
        You only receive notifications if you turn them on yourself and your browser asks you. For this we store a technical
        address of your browser (push subscription) and which messages you want: a reminder on the morning of an event day
        for saved events and RSVPs, and the weekly tip on Thursday. The messages go through your browser’s push service
        (e.g. Apple, Google or Mozilla). You can turn them off at any time in your profile or in your browser settings; we
        then delete the push subscription.
      </p>

      <h3>8. Submitting events and organiser accounts</h3>
      <p>
        If you submit an event, we store your name and email so we can ask questions, as well as the event details and the
        flyer. After approval, the event details are public; your name and email are not. For an organiser account we also
        store your proof (e.g. Instagram or website) and which organiser your account is linked to.
      </p>
      <p>
        Information about DJs, artists and organisers (name, line-up, public profiles) comes from public sources. AI tools
        (Claude by Anthropic) help us collect this public information. No data of our users is passed on in the process. If
        you are an artist or organiser and do not want to be mentioned, write to us at {mail}.
      </p>

      <h3>9. Your rights</h3>
      <p>
        At any time you can request information about your data, have incorrect data corrected, request the deletion of your
        account and data, receive a copy of your data and object to processing. You can withdraw consent (e.g. for push) at
        any time. You can delete your account yourself in your profile (“Delete account”). For everything else, write to{" "}
        {mail}. We reply within 30 days.
      </p>
      <p>
        You can also complain to the supervisory authority: in Switzerland the Federal Data Protection and Information
        Commissioner (<a href="https://www.edoeb.admin.ch" {...ext}>FDPIC</a>), in the EU the data protection authority of
        your country of residence.
      </p>

      <h3>10. How long we keep data</h3>
      <ul>
        <li>Account, saved events, friends, comments and ratings: until you delete your account</li>
        <li>Photos and videos: until you or we remove them; rejected ones are deleted immediately</li>
        <li>Push subscription: until you turn off notifications or the browser invalidates it</li>
        <li>Submitted events with contact details: at most 12 months after the event</li>
        <li>Protection against abuse (submissions, flyers, push): obfuscated IP address (hash), at most 2 days</li>
        <li>Server logs: a few days to weeks, depending on the provider</li>
      </ul>

      <h3>11. Who we entrust with data</h3>
      <p>We do not sell data. To run the app we use these service providers, who process data only on our behalf:</p>
      <ul>
        <li><b>Supabase</b> (database, login, file storage, login emails). The data is stored in a data centre in Ireland (EU). Supabase Inc. is based in the USA.</li>
        <li><b>Vercel</b> (hosting of the web app and server logs). Vercel Inc. is based in the USA; requests may also be processed in the USA.</li>
        <li><b>OpenFreeMap</b> (map tiles, sees your IP address)</li>
        <li><b>Push services</b> of your browser (Apple, Google, Mozilla), only if you turn on notifications</li>
      </ul>
      <p>
        For transfers to the USA we rely on the Swiss-US and EU-US Data Privacy Framework where the provider is certified,
        and otherwise on the European Commission’s standard contractual clauses, which the FDPIC recognises.
      </p>
      <p>When you open links to tickets, Google Calendar, Instagram or directions, those providers’ privacy rules apply.</p>

      <h3>12. Legal bases (for people in the EU)</h3>
      <p>
        We process your data to provide you with the app and your account (Art. 6(1)(b) GDPR), with your consent, e.g. for
        push and uploads (point (a)), and based on our legitimate interest in secure operation and complete event
        information (point (f)).
      </p>

      <h3>13. Security and changes</h3>
      <p>
        The connection to the app is encrypted (HTTPS). Database access is protected by permissions so that each person only
        sees their own private data. We adapt this policy when the app changes. The version published here applies.
      </p>
    </>
  );
}

export function TermsEn() {
  return (
    <>
      <p>
        These terms apply to the “Place to be” web app by {LEGAL.operator} (“we”). By creating an account, uploading content
        or submitting an event, you accept them. How we handle data is described in the{" "}
        <Link href="/datenschutz">privacy policy</Link>.
      </p>

      <h3>1. What Place to be is</h3>
      <p>
        Place to be shows public events in the city of Zurich. The app is free. We are not the organiser of the events and do
        not sell tickets. You buy tickets directly from the organiser or their ticket provider, on their terms.
      </p>
      <p>
        We do our best to keep all information correct but give no guarantee. Events can change or be cancelled. Check
        important details (time, price, age, entry) with the organiser. The Hot ranking, crowd and age information are our
        estimates.
      </p>

      <h3>2. Account</h3>
      <p>
        You may create an account from the age of {LEGAL.minAge}. One account per person, no false information, and you are
        responsible for everything that happens through your account. The organiser decides whether you are admitted to an
        event (e.g. minimum age 18).
      </p>

      <h3>3. Rules for comments, ratings, names and Instagram</h3>
      <p>Be fair. In particular, the following is not allowed:</p>
      <ul>
        <li>insults, threats, harassment, hate speech, discrimination</li>
        <li>false statements of fact about people, clubs or organisers</li>
        <li>other people’s personal data (e.g. phone numbers, addresses, photos without consent)</li>
        <li>advertising, spam, chain letters, or bought or fake ratings</li>
        <li>content about drugs, violence or other criminal acts</li>
        <li>pornographic or sexually suggestive content</li>
      </ul>
      <p>
        Only rate events you attended. Only enter your own Instagram name and do not pretend to be someone else.
      </p>

      <h3>4. Photos and videos from guests</h3>
      <p>By uploading photos or videos you confirm:</p>
      <ul>
        <li>You took them yourself or are allowed to use them.</li>
        <li>
          Recognisable people agree to being shown in the app. No recordings of people under 16, no nudity, nothing that
          humiliates anyone.
        </li>
        <li>The house rules of the club or organiser allow recordings (some clubs prohibit photos).</li>
      </ul>
      <p>
        You keep the rights to your recordings. However, you allow us to show them free of charge in the app and on Place to
        be’s social media channels, credited with your Instagram name if provided. This permission ends when the recording is
        deleted. Everything is checked before publication. There is no right to publication.
      </p>

      <h3>5. For organisers</h3>
      <p>
        By submitting an event or using an organiser account, you confirm that the information is correct and that you may
        use the flyer, logos and images. You allow us to show them free of charge in the app and to point to the event. An
        organiser account is only valid for your own club or event series. We check every submission and decide freely what
        is published. We can withdraw an organiser account at any time.
      </p>
      <p>
        Flyers that we take from organisers’ public pages ourselves are shown with their source to point to the event. If you
        hold rights to an image shown and do not want it in the app, tell us via{" "}
        <Link href="/melden?typ=flyer">Report</Link>. We will then remove it.
      </p>

      <h3>6. What we may do</h3>
      <p>
        We may remove content that breaks these rules or the law without warning, and block or delete accounts. If you notice
        content that is not okay, report it via <Link href="/melden">Report</Link> (below every event, comment and guest
        photo) or at {mail}.
      </p>
      <p>
        We check reports as quickly as possible, usually within 48 hours. We immediately take down guest photos and videos in
        which someone recognises themselves and does not want to be shown. We remove flyers and images as soon as the rights
        holder asks us to.
      </p>

      <h3>7. Liability</h3>
      <p>
        We are only liable for damage that we cause intentionally or through gross negligence, as far as the law permits. We
        are not liable for events, tickets, linked pages and content from other users. The app may be temporarily
        unavailable, and we can change or discontinue features.
      </p>

      <h3>8. Deleting your account and changes</h3>
      <p>
        You can delete your account yourself in your profile at any time (“Delete account”) or write to us at {mail}. We can
        adapt these terms. We announce important changes in the app.
      </p>

      <h3>9. Law and jurisdiction</h3>
      <p>
        Swiss law applies. The place of jurisdiction is Zurich. Mandatory places of jurisdiction for consumers remain
        reserved.
      </p>
    </>
  );
}
