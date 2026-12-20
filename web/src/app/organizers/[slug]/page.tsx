import { notFound } from "next/navigation";
import Profile, { igUrl } from "@/components/Profile";
import { OrganizerRating } from "@/components/Feedback";
import { getOrganizer } from "@/lib/data";
import { dict, tl } from "@/lib/i18n";
import { getLang } from "@/lib/lang";

export default async function OrganizerPage(props: PageProps<"/organizers/[slug]">) {
  const { slug } = await props.params;
  const r = await getOrganizer(slug);
  if (!r) notFound();
  const lang = await getLang();
  const t = dict(lang);
  const o = r.organizer;
  return (
    <Profile
      lang={lang}
      name={o.name}
      subtitle={t.organizer}
      extra={<OrganizerRating slug={o.slug} />}
      about={tl(o.about, lang)}
      round={false}
      target={"org:" + o.slug}
      links={[
        { label: t.website, href: o.website ?? null },
        { label: "Instagram", href: igUrl(o.instagram) },
      ]}
      events={r.events}
    />
  );
}
