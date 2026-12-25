"use client";
import { useEffect, useRef } from "react";
import { GENRES } from "@/lib/types";
import { Flame, X } from "./Icons";
import { useApp } from "./Providers";

type Props = {
  count: number;
  hot: boolean;
  setHot: (v: boolean) => void;
  free: boolean;
  setFree: (v: boolean) => void;
  genres: Set<string>;
  toggleGenre: (g: string) => void;
  onPrefs: () => void;
  onReset: () => void;
  onClose: () => void;
};

/** Alle selteneren Filter an einem Ort, damit oben nur Tag und Kategorie stehen */
export default function FilterSheet({ count, hot, setHot, free, setFree, genres, toggleGenre, onPrefs, onReset, onClose }: Props) {
  const { t, lang } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  const close = () => ref.current?.close();
  return (
    <dialog ref={ref} className="sheet" aria-labelledby="fs-t" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="sheetIn">
        <div className="sheetHead">
          <h3 id="fs-t">{t.filter}</h3>
          <button className="iconbtn" aria-label={t.close} onClick={close}><X /></button>
        </div>
        <h4>{t.sort}</h4>
        <div className="seg" role="group" aria-label={t.sort}>
          <button aria-pressed={!hot} onClick={() => setHot(false)}>{t.byTime}</button>
          <button aria-pressed={hot} onClick={() => setHot(true)}><Flame size={16} />{t.byHot}</button>
        </div>
        <h4>{t.genre}</h4>
        <div className="wrap" role="group" aria-label={t.genre}>
          {GENRES.map((g) => (
            <button key={g} className="chip" aria-pressed={genres.has(g)} onClick={() => toggleGenre(g)}>{g}</button>
          ))}
        </div>
        <button className="swRow" role="switch" aria-checked={free} onClick={() => setFree(!free)}>
          <b>{t.onlyFree}</b><span className="pfSw" data-on={free ? "1" : "0"} aria-hidden="true" />
        </button>
        <button className="linkbtn" onClick={() => { close(); onPrefs(); }}>{t.editPrefs}</button>
        <div className="obAct">
          <button className="act" onClick={onReset}>{t.resetS}</button>
          <button className="act pri" onClick={close}>{lang === "de" ? `${count === 1 ? t.event1 : `${count} ${t.events}`} zeigen` : `Show ${count === 1 ? t.event1 : `${count} ${t.events}`}`}</button>
        </div>
      </div>
    </dialog>
  );
}
