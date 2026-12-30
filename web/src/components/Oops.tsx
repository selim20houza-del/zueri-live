import Header from "./Header";

/** Freundliche Seite, wenn etwas nicht gefunden wurde oder nicht geklappt hat */
export default function Oops({ emoji, title, text, children }: { emoji: string; title: string; text: string; children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="page dbody oops">
        <span aria-hidden="true">{emoji}</span>
        <h2>{title}</h2>
        <p>{text}</p>
        {children}
      </main>
    </>
  );
}
