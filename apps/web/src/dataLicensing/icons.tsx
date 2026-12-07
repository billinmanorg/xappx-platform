/** Small stroke icons for /data-licensing (replace emojis, which render differently on every phone). */
const PATHS: Record<string, string> = {
  bulb: "M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2z",
  shield: "M12 2l8 3v6c0 5-3.4 9.4-8 11-4.6-1.6-8-6-8-11V5l8-3z M9 12l2 2 4-4",
  doc: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z M14 2v6h6 M8 13h8 M8 17h8",
  cash: "M2 7h20v10H2z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z M6 12h.01 M18 12h.01",
  mail: "M3 5h18v14H3z M3 7l9 6 9-6",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
  phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z",
  handshake: "M4 11l4-4h4l2 2 3-3 3 3-7 7-2-2-2 2-5-5z M9 15l2 2 M11 13l2 2",
  coins: "M8 10a6 2.5 0 1 0 12 0 6 2.5 0 1 0-12 0z M8 10v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-4 M4 14a6 2.5 0 0 0 4 2.3 M4 14v4c0 1.4 2.7 2.5 6 2.5 1.1 0 2.1-.1 3-.3",
  check: "M20 6L9 17l-5-5",
  lock: "M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21a8 8 0 0 1 16 0",
  bank: "M3 10l9-6 9 6 M5 10v9 M9 10v9 M15 10v9 M19 10v9 M3 19h18",
  ban: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M5 5l14 14",
};

export function Icon({ name, size = 22, className = "" }: { name: keyof typeof PATHS | string; size?: number; className?: string }) {
  const d = PATHS[name] ?? PATHS.doc;
  return (
    <svg className={`dl-icon ${className}`.trim()} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
