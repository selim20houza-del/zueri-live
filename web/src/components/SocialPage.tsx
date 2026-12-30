import Header from "./Header";

/** Rahmen für die Seiten Freunde und Crews */
export default function SocialPage({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="page dbody so">
        <h2>{title}</h2>
        {sub && <p className="soSub">{sub}</p>}
        {children}
      </main>
    </>
  );
}
