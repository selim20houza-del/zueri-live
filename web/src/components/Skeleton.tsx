/** Platzhalter, der beim Tippen sofort erscheint, bis die Seite da ist (loading.tsx) */
export default function Skeleton({ rows = 5, head = false }: { rows?: number; head?: boolean }) {
  return (
    <div className="page skel" role="status" aria-label="Lädt / Loading">
      {head && <div className="skHead" />}
      <div className="dbody">
        <div className="skB skT" />
        {Array.from({ length: rows }, (_, i) => <div key={i} className="skB" />)}
      </div>
    </div>
  );
}
