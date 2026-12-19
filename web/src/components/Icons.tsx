const s = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const Heart = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...s}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
);
export const Pin = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...s}><path d="M12 22s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></svg>);
export const Clock = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...s}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>);
export const Ticket = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...s}><path d="M3 10a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V6H3z" /></svg>);
export const People = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...s}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></svg>);
export const Bus = () => (<svg width="22" height="22" viewBox="0 0 24 24" {...s}><rect x="4" y="3" width="16" height="15" rx="3" /><path d="M4 11h16M8 18v3M16 18v3" /></svg>);
export const Chev = () => (<svg className="chev" width="18" height="18" viewBox="0 0 24 24" {...s} strokeWidth={2.4}><path d="m9 6 6 6-6 6" /></svg>);
export const Back = () => (<svg width="18" height="18" viewBox="0 0 24 24" {...s} strokeWidth={2.6}><path d="m15 6-6 6 6 6" /></svg>);
export const X = () => (<svg width="18" height="18" viewBox="0 0 24 24" {...s} strokeWidth={2.6}><path d="M6 6l12 12M18 6 6 18" /></svg>);
export const Share = () => (<svg width="18" height="18" viewBox="0 0 24 24" {...s}><path d="M4 12v7h16v-7M12 3v12M7 8l5-5 5 5" /></svg>);
export const Route = () => (<svg width="18" height="18" viewBox="0 0 24 24" {...s}><circle cx="5" cy="19" r="2" /><circle cx="19" cy="5" r="2" /><path d="M7 19h7a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h7" /></svg>);
export const Search = () => (<svg width="18" height="18" viewBox="0 0 24 24" {...s} strokeWidth={2.4}><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>);
export const Menu = () => (<svg width="20" height="20" viewBox="0 0 24 24" {...s} strokeWidth={2.4}><path d="M4 7h16M4 12h16M4 17h16" /></svg>);
export const ListI = () => (<svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" /></svg>);
export const MapI = () => (<svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" /></svg>);
export const HomeI = () => (<svg width="22" height="22" viewBox="0 0 24 24" {...s}><path d="M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10" /></svg>);
export const UserI = () => (<svg width="22" height="22" viewBox="0 0 24 24" {...s}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>);
export const Star = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.6 6.6L21 9.3l-5 4.4 1.5 6.8L12 17l-5.5 3.5L8 13.7 3 9.3l6.4-.7z" /></svg>);
export const Logo = () => (<svg width="20" height="20" viewBox="0 0 24 24"><path d="M3 21 21 3v18z" fill="#000" /></svg>);
export const Stripes = () => (
  <svg className="stripes" viewBox="0 0 420 160" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    {Array.from({ length: 14 }, (_, i) => (
      <rect key={i} x={i * 44 - 80} y={-40} width={18} height={260} transform={`rotate(25 ${i * 44} 80)`} fill="#fff" />
    ))}
  </svg>
);
export const Flame = ({ size = 14, on = true }: { size?: number; on?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity: on ? 1 : 0.22 }}>
    <path fill="currentColor" d="M12 2c1 3.2-.6 5-2 6.6C8.6 10.2 7 12 7 14.6A5 5 0 0 0 12 22a5.6 5.6 0 0 0 5.8-5.6c0-3.1-1.7-4.7-2.6-6.4-.4 1.4-1.1 2.3-2 2.8.4-3.6-.4-7.3-1.2-10.8z" />
  </svg>
);
