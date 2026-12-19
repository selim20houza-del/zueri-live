"use client";
import Link from "next/link";

/** Nach dem Login zurück auf /veranstalter (Cookie «next», siehe auth/callback) */
export default function LoginFirst({ label }: { label: string }) {
  return (
    <Link
      href="/login"
      className="act pri"
      onClick={() => {
        document.cookie = `next=${encodeURIComponent("/veranstalter")}; path=/; max-age=3600; samesite=lax`;
      }}
    >
      {label}
    </Link>
  );
}
