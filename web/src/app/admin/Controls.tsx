"use client";
import { useEffect, useState } from "react";
import { useFormStatus } from "react-dom";
import { fold, matches, wordsOf } from "@/lib/search";

/** Knopf für Schritte, die sofort wirken: erst beim zweiten Tippen wird abgeschickt */
export function ConfirmButton({ children, ask = "Wirklich?", className = "linkbtn" }: { children: React.ReactNode; ask?: string; className?: string }) {
  const { pending } = useFormStatus();
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const id = setTimeout(() => setArmed(false), 4000);
    return () => clearTimeout(id);
  }, [armed]);
  return (
    <button className={className + (armed ? " sure" : "")} disabled={pending} aria-live="polite"
      onClick={(e) => {
        if (armed) return;
        e.preventDefault();
        setArmed(true);
      }}>
      {pending ? "Moment…" : armed ? ask : children}
    </button>
  );
}

/** Lange Liste: zuerst nur ein paar Einträge, der Rest über Suche oder «Alle zeigen» */
export function LongList({ items, first = 8, placeholder }: { items: { key: string; text: string; node: React.ReactNode }[]; first?: number; placeholder: string }) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const words = wordsOf(q);
  const hits = words.length ? items.filter((i) => matches(fold(i.text), words)) : items;
  const shown = all || words.length ? hits : hits.slice(0, first);
  return (
    <>
      {items.length > first && (
        <div className="form"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} /></div>
      )}
      {shown.map((i) => <div key={i.key}>{i.node}</div>)}
      {words.length > 0 && !hits.length && <p className="meta">Nichts gefunden.</p>}
      {hits.length > shown.length && <button className="act" style={{ width: "100%", marginTop: 12 }} onClick={() => setAll(true)}>Alle {hits.length} zeigen</button>}
    </>
  );
}

type Hit = { attrs: { label: string; lat: number; lon: number } };

/** Ort beim Freischalten: bestehenden wählen oder neuen anlegen. Die Koordinaten findet swisstopo über die Adresse. */
export function VenueFields({ venues, name, address }: { venues: { id: string; name: string }[]; name: string; address: string }) {
  const [id, setId] = useState(() => venues.find((v) => fold(v.name) === fold(name))?.id ?? "");
  const [pos, setPos] = useState({ lat: "", lng: "" });
  const [hint, setHint] = useState("");
  const find = async () => {
    setHint("Sucht…");
    try {
      const text = /z(ü|ue|u)rich/i.test(address) ? address : `${address} Zürich`;
      const r = await fetch(`https://api3.geo.admin.ch/rest/services/api/SearchServer?type=locations&origins=address&sr=4326&limit=1&searchText=${encodeURIComponent(text)}`);
      const hit = ((await r.json()) as { results?: Hit[] }).results?.[0]?.attrs;
      if (!hit) return setHint("Adresse nicht gefunden. Bitte Koordinaten von Hand eintragen.");
      setPos({ lat: hit.lat.toFixed(5), lng: hit.lon.toFixed(5) });
      setHint(`Gefunden: ${hit.label.replace(/<[^>]+>/g, "")}. Bitte kurz prüfen.`);
    } catch {
      setHint("Die Suche ist gerade nicht erreichbar. Bitte Koordinaten von Hand eintragen.");
    }
  };
  return (
    <>
      <label>Ort
        <select name="venue_id" value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Neuer Ort: {name}</option>
          {venues.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </label>
      {!id && (
        <>
          <button type="button" className="act" onClick={find}>📍 Koordinaten zur Adresse suchen</button>
          {hint && <p className="meta" role="status" style={{ margin: 0 }}>{hint}</p>}
          <div className="two">
            <label>Breitengrad <small>z. B. 47.3866</small><input name="lat" inputMode="decimal" required pattern="4[67]\.\d+" title="z. B. 47.3866" value={pos.lat} onChange={(e) => setPos({ ...pos, lat: e.target.value })} /></label>
            <label>Längengrad <small>z. B. 8.5180</small><input name="lng" inputMode="decimal" required pattern="8\.\d+" title="z. B. 8.5180" value={pos.lng} onChange={(e) => setPos({ ...pos, lng: e.target.value })} /></label>
            <label>Quartier<input name="district" placeholder="Kreis 5" /></label>
            <label>Haltestelle<input name="stop" placeholder="Hardbrücke" /></label>
          </div>
        </>
      )}
    </>
  );
}
