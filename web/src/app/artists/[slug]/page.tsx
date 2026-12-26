import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Profile, { igUrl } from "@/components/Profile";
import { getArtist } from "@/lib/data";
import { dict, tl } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { shareMeta } from "@/lib/site";

export async function generateMetadata(props: PageProps<"/artists/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const r = await getArtist(slug);
  if (!r) return {};
  const lang = await getLang();
  const about = tl(r.artist.bio, lang) || (lang === "de" ? `Alle Auftritte von ${r.artist.name} in Zürich.` : `All upcoming gigs of ${r.artist.name} in Zürich.`);
  return shareMeta({ title: `${r.artist.name} · Place to be`, description: about, path: `/artists/${encodeURIComponent(slug)}`, lang });
}

export default async function ArtistPage(props: PageProps<"/artists/[slug]">) {
  const { slug } = await props.params;
  const r = await getArtist(slug);
  if (!r) notFound();
  const lang = await getLang();
  const t = dict(lang);
  const a = r.artist;
  const isDj = r.events.some((e) => e.category === "party" && e.lineup.some((l) => l.artist.slug === slug));
  const subtitle = [isDj ? t.dj : t.artist, a.genres.join(", "), a.origin ? `${t.from} ${a.origin}` : ""].filter(Boolean).join(" · ");
  return (
    <Profile
      lang={lang}
      name={a.name}
      subtitle={subtitle}
      about={tl(a.bio, lang)}
      round
      target={"dj:" + a.slug}
      links={[
        { label: "Instagram", href: igUrl(a.instagram) },
        { label: "SoundCloud", href: a.soundcloud ?? null },
        { label: "Spotify", href: a.spotify ?? null },
      ]}
      events={r.events}
    />
  );
}
