"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { canGoBack } from "@/lib/in-app";
import { Back } from "./Icons";

/** Zurück zur letzten Seite in der App. Wer direkt über einen Link gekommen ist, landet auf der Startseite. */
export default function BackButton({ label }: { label: string }) {
  const router = useRouter();
  return (
    <Link href="/" className="backbtn" aria-label={label}
      onClick={(e) => {
        if (!canGoBack()) return;
        e.preventDefault();
        router.back();
      }}>
      <Back />
    </Link>
  );
}
