"use client";
import { useState } from "react";

/** Bildtext mit einem Tipp in die Zwischenablage kopieren (zum Einfügen in Instagram) */
export default function CopyCaption({ text, label = "Bildtext kopieren" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      window.prompt(`${label}:`, text);
    }
  };
  return (
    <button type="button" className="mpCopy" onClick={copy}>
      {done ? "✓ Kopiert" : label}
    </button>
  );
}
