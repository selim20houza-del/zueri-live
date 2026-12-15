"use client";
import { useState } from "react";
import { AGE_GROUPS } from "@/lib/hot";
import { CAT_COLOR } from "@/lib/i18n";
import { CATEGORIES, GENRES, type Category } from "@/lib/types";
import { useApp } from "./Providers";

export default function Onboarding({ onDone }: { onDone: () => void }) {
  const { t, lang, prefs, savePrefs } = useApp();
  const [age, setAge] = useState<number | null>(prefs?.age ?? null);
  const [cats, setCats] = useState<Category[]>(prefs?.cats ?? []);
  const [genres, setGenres] = useState<string[]>(prefs?.genres ?? []);
  const tog = <T,>(a: T[], v: T) => (a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);

  return (
    <div className="ov" role="dialog" aria-modal="true" aria-labelledby="ob-t">
      <div className="box">
        <h3 id="ob-t">{t.obT}</h3>
        <p style={{ margin: 0, color: "var(--mut)" }}>{t.obS}</p>
        <h4>{t.obAge}</h4>
        <div className="wrap" role="group" aria-label={t.obAge}>
          {AGE_GROUPS.map((g) => (
            <button key={g.key} className="chip" aria-pressed={age === g.age}
              onClick={() => setAge(age === g.age ? null : g.age)}>
              {g[lang]}
            </button>
          ))}
        </div>
        <p className="obNote">{t.obAgeS}</p>
        <h4>{t.obCat}</h4>
        <div className="wrap">
          {CATEGORIES.map((c) => (
            <button key={c} className="chip" style={{ "--c": CAT_COLOR[c] } as React.CSSProperties} aria-pressed={cats.includes(c)} onClick={() => setCats(tog(cats, c))}>
              <i />{t.cat[c]}
            </button>
          ))}
        </div>
        <h4>{t.obGen}</h4>
        <div className="wrap">
          {GENRES.map((g) => (
            <button key={g} className="chip g" aria-pressed={genres.includes(g)}
              onClick={() => {
                setGenres(tog(genres, g));
                if (!cats.includes("party")) setCats([...cats, "party"]);
              }}>
              {g}
            </button>
          ))}
        </div>
        <div className="obAct">
          <button className="act" onClick={() => { if (!prefs) savePrefs({ cats: [], genres: [], age: null }); onDone(); }}>{t.obSkip}</button>
          <button className="act pri" onClick={() => { savePrefs({ cats, genres, age }); onDone(); }}>{t.obGo}</button>
        </div>
      </div>
    </div>
  );
}
