"use client";
import { useEffect } from "react";
import "./globals.css";

// Letzte Sicherung, wenn sogar der Rahmen der App nicht lädt (z. B. Datenbank nicht erreichbar).
// Ohne Providers, deshalb zweisprachig statt nach Spracheinstellung.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <html lang="de">
      <body>
        <title>Place to be</title>
        <div className="page dbody oops">
          <span aria-hidden="true">🔌</span>
          <h2>Kurze Pause</h2>
          <p>Place to be ist gerade nicht erreichbar. Versuch es gleich nochmals.<br /><span lang="en">We’ll be right back. Please try again.</span></p>
          <button className="act pri" onClick={() => retry()}>Nochmals versuchen</button>
        </div>
      </body>
    </html>
  );
}
