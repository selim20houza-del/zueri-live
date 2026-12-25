"use client";
import { useEffect, useRef } from "react";
import type { LayerSpecification, Map as MLMap, Marker, StyleSpecification } from "maplibre-gl";
import { ACCENT, CAT_COLOR } from "@/lib/i18n";
import { CITY_BOUNDARY, CITY_MASK, MAP_STYLE, ZURICH_BOUNDS } from "@/lib/geo";
import type { EventCard } from "@/lib/types";

type Props = {
  events: EventCard[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Kleine Karte auf der Event-Seite: zentriert auf ein Event, ohne Bedienung */
  mini?: boolean;
};

/** Färbt die helle Grundkarte (OpenFreeMap Positron) schwarz ein und legt die Stadtgrenze darüber. */
function darken(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((layer) => {
    const id = layer.id.toLowerCase();
    const paint: Record<string, unknown> = { ...(layer as { paint?: object }).paint };
    if (layer.type === "background") paint["background-color"] = "#050506";
    else if (layer.type === "fill") {
      if (id.includes("water")) paint["fill-color"] = "#0b1a26";
      else if (/park|wood|grass|forest|green|landcover/.test(id)) paint["fill-color"] = "#0b130e";
      else if (id.includes("building")) paint["fill-color"] = "#121215";
      else paint["fill-color"] = "#08080a";
      paint["fill-outline-color"] = "rgba(0,0,0,0)";
    } else if (layer.type === "line") {
      if (id.includes("water")) paint["line-color"] = "#0b1a26";
      else if (/rail|transit/.test(id)) paint["line-color"] = "#1b1b20";
      else if (/boundary|admin/.test(id)) paint["line-color"] = "#202026";
      else paint["line-color"] = "#1d1d22";
    } else if (layer.type === "symbol") {
      paint["text-color"] = "#6f737c";
      paint["text-halo-color"] = "#000000";
    }
    return { ...layer, paint } as LayerSpecification;
  });
  return {
    ...style,
    sources: { ...style.sources, "city-mask": { type: "geojson", data: CITY_MASK }, city: { type: "geojson", data: CITY_BOUNDARY } },
    layers: [
      ...layers,
      { id: "city-mask", type: "fill", source: "city-mask", paint: { "fill-color": "#000000", "fill-opacity": 0.5 } },
      { id: "city", type: "line", source: "city", paint: { "line-color": ACCENT, "line-width": 2, "line-dasharray": [3, 2] } },
    ],
  };
}

/**
 * Der dunkle Kartenstil, einmal pro Besuch geladen. Er wird vor dem ersten Zeichnen eingefärbt,
 * sonst erscheint die Karte zuerst weiss und wird erst dunkel, wenn alle Kacheln da sind.
 */
let darkStyle: Promise<StyleSpecification> | null = null;
const loadStyle = () =>
  (darkStyle ??= fetch(MAP_STYLE)
    .then((r) => {
      if (!r.ok) throw new Error(`Kartenstil: ${r.status}`);
      return r.json();
    })
    .then(darken)
    .catch((e) => {
      darkStyle = null; // beim nächsten Öffnen nochmals versuchen
      throw e;
    }));

export default function EventMap({ events, selectedId, onSelect, mini }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const onSel = useRef(onSelect);
  onSel.current = onSelect;

  // Karte einmal erstellen
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Fällt der Stil aus, bleibt die Karte leer, die Pins sind trotzdem da
      const empty: StyleSpecification = { version: 8, sources: {}, layers: [] };
      const [ml, style] = await Promise.all([import("maplibre-gl"), loadStyle().catch(() => empty)]);
      if (cancelled || !box.current) return;
      const m = new ml.Map({
        container: box.current,
        style,
        bounds: mini ? undefined : ZURICH_BOUNDS,
        // Unten Platz für die Legende lassen, damit die ganze Stadtgrenze zu sehen ist
        fitBoundsOptions: { padding: { top: 14, left: 14, right: 14, bottom: 64 } },
        center: mini && events[0] ? [events[0].venue.lng, events[0].venue.lat] : undefined,
        zoom: mini ? 14.5 : undefined,
        interactive: !mini,
        attributionControl: { compact: true },
      });
      if (!mini) m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      map.current = m;
      drawMarkers(ml);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function drawMarkers(mlArg?: typeof import("maplibre-gl")) {
    const m = map.current;
    if (!m) return;
    const ml = mlArg ?? (await import("maplibre-gl"));
    markers.current.forEach((mk) => mk.remove());
    markers.current = [];
    // Events am gleichen Ort nur einmal zeigen (das gewählte gewinnt)
    const seen = new Set<string>();
    const ordered = [...events].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId));
    for (const e of ordered) {
      if (seen.has(e.venue.id)) continue;
      seen.add(e.venue.id);
      const el = document.createElement("button");
      const live = !e.cancelled && Date.parse(e.startsAt) <= Date.now() && Date.now() < Date.parse(e.endsAt);
      el.className = "pin" + (e.id === selectedId ? " on" : "") + (live ? " live" : "");
      el.style.setProperty("--c", CAT_COLOR[e.category]);
      el.setAttribute("aria-label", `${e.title.de}, ${e.venue.name}`);
      el.addEventListener("click", (ev) => {
        ev.stopPropagation();
        onSel.current?.(e.id);
      });
      markers.current.push(new ml.Marker({ element: el }).setLngLat([e.venue.lng, e.venue.lat]).addTo(m));
    }
  }

  useEffect(() => {
    drawMarkers();
    const m = map.current;
    const sel = events.find((e) => e.id === selectedId);
    if (m && sel && !mini) m.easeTo({ center: [sel.venue.lng, sel.venue.lat], zoom: Math.max(m.getZoom(), 14), duration: 600 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events, selectedId]);

  return <div ref={box} className="ml" style={mini ? { position: "absolute", inset: 0 } : undefined} />;
}
