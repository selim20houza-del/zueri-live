"use client";
import { useEffect, useRef } from "react";
import type { Map as MLMap, Marker } from "maplibre-gl";
import { ACCENT, CAT_COLOR } from "@/lib/i18n";
import { CITY_BOUNDARY, CITY_MASK, MAP_STYLE, ZURICH_BOUNDS } from "@/lib/geo";
import type { EventItem } from "@/lib/types";

type Props = {
  events: EventItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  /** Kleine Karte auf der Event-Seite: zentriert auf ein Event, ohne Bedienung */
  mini?: boolean;
};

/** Färbt die helle Grundkarte (OpenFreeMap Positron) schwarz ein. */
function darken(m: MLMap) {
  for (const layer of m.getStyle().layers ?? []) {
    const id = layer.id.toLowerCase();
    const set = (prop: string, value: unknown) => {
      try {
        m.setPaintProperty(layer.id, prop, value);
      } catch {}
    };
    if (layer.type === "background") set("background-color", "#050506");
    else if (layer.type === "fill") {
      if (id.includes("water")) set("fill-color", "#0b1a26");
      else if (/park|wood|grass|forest|green|landcover/.test(id)) set("fill-color", "#0b130e");
      else if (id.includes("building")) set("fill-color", "#121215");
      else set("fill-color", "#08080a");
      set("fill-outline-color", "rgba(0,0,0,0)");
    } else if (layer.type === "line") {
      if (id.includes("water")) set("line-color", "#0b1a26");
      else if (/rail|transit/.test(id)) set("line-color", "#1b1b20");
      else if (/boundary|admin/.test(id)) set("line-color", "#202026");
      else set("line-color", "#1d1d22");
    } else if (layer.type === "symbol") {
      set("text-color", "#6f737c");
      set("text-halo-color", "#000000");
    }
  }
}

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
      const ml = await import("maplibre-gl");
      if (cancelled || !box.current) return;
      const m = new ml.Map({
        container: box.current,
        style: MAP_STYLE,
        bounds: mini ? undefined : ZURICH_BOUNDS,
        center: mini && events[0] ? [events[0].venue.lng, events[0].venue.lat] : undefined,
        zoom: mini ? 14.5 : undefined,
        interactive: !mini,
        attributionControl: { compact: true },
      });
      if (!mini) m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      m.on("load", () => {
        darken(m);
        m.addSource("city-mask", { type: "geojson", data: CITY_MASK });
        m.addLayer({ id: "city-mask", type: "fill", source: "city-mask", paint: { "fill-color": "#000000", "fill-opacity": 0.5 } });
        m.addSource("city", { type: "geojson", data: CITY_BOUNDARY });
        m.addLayer({
          id: "city",
          type: "line",
          source: "city",
          paint: { "line-color": ACCENT, "line-width": 2, "line-dasharray": [3, 2] },
        });
      });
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
