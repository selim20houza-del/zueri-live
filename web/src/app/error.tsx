"use client";
import Link from "next/link";
import { useEffect } from "react";
import Oops from "@/components/Oops";
import { useApp } from "@/components/Providers";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const de = useApp().lang === "de";
  useEffect(() => console.error(error), [error]);
  return (
    <Oops
      emoji="🔌"
      title={de ? "Das hat nicht geklappt" : "That didn’t work"}
      text={de ? "Da ist bei uns etwas schiefgelaufen. Versuch es nochmals, meistens geht es dann." : "Something went wrong on our side. Try again, that usually fixes it."}
    >
      <button className="act pri" onClick={() => retry()}>{de ? "Nochmals versuchen" : "Try again"}</button>
      <Link href="/" className="act">{de ? "Zur Startseite" : "Go to the home page"}</Link>
    </Oops>
  );
}
