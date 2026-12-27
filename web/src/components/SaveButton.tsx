"use client";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/** Speichern-Knopf in einem Formular: zeigt «Speichert…» und danach kurz «✓ Gespeichert» */
export default function SaveButton({ children = "Speichern", className = "linkbtn", done = "✓ Gespeichert", busy = "Speichert…" }: { children?: React.ReactNode; className?: string; done?: string; busy?: string }) {
  const { pending } = useFormStatus();
  const [ok, setOk] = useState(false);
  const was = useRef(false);
  useEffect(() => {
    if (was.current && !pending) {
      const a = setTimeout(() => setOk(true), 0);
      const b = setTimeout(() => setOk(false), 2500);
      was.current = false;
      return () => { clearTimeout(a); clearTimeout(b); };
    }
    was.current = pending;
  }, [pending]);
  return <button className={className} disabled={pending} aria-live="polite">{pending ? busy : ok ? done : children}</button>;
}
