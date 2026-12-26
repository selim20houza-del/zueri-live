import Explorer, { type Day, type Initial } from "@/components/Explorer";
import { getEvents, toCard } from "@/lib/data";
import { shareMeta } from "@/lib/site";
import { hasSupabase } from "@/lib/supabase/env";
import { CATEGORIES, GENRES, type Category } from "@/lib/types";

export const metadata = shareMeta({ title: "Entdecken · Place to be", description: "Alle Events in Zürich als Liste und auf der Karte: nach Tag, Kategorie und Musikrichtung filtern.", path: "/entdecken" });

const DAYS: Day[] = ["live", "fy", "all", "night", "0", "1", "we", "fav"];

// Liste und Karte mit Filtern. Die Startseite verlinkt hierher, z. B. /entdecken?kat=party
export default async function Discover({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k][0] : sp[k]);
  const initial: Initial = {
    day: DAYS.includes(one("tag") as Day) ? (one("tag") as Day) : undefined,
    cats: (one("kat") ?? "").split(",").filter((c): c is Category => CATEGORIES.includes(c as Category)),
    genres: (one("musik") ?? "").split(",").filter((g) => GENRES.includes(g)),
    hot: one("hot") === "1",
    free: one("gratis") === "1",
    q: one("q")?.slice(0, 80) || undefined,
    view: one("ansicht") === "karte" ? "map" : "list",
  };
  const events = (await getEvents()).map(toCard);
  return <Explorer key={JSON.stringify(initial)} events={events} demo={!hasSupabase} initial={initial} />;
}
