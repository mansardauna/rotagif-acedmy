const paths = {
  home: "M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  award: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM9 13.5 8 21l4-2 4 2-1-7.5",
  pencil: "M4 20h4L20 8l-4-4L4 16v4ZM14 6l4 4",
  shield: "M12 3 4.5 6v5c0 5 3 8.5 7.5 10 4.5-1.5 7.5-5 7.5-10V6L12 3Z",
  inbox: "M4 5h16v14H4zM4 13h4.5l1.5 2.5h4l1.5-2.5H20",
  flag: "M5 21V4h13l-2.5 4.5L18 13H5",
  people: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM3 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 11a3 3 0 0 0 0-6M18 14.5c2 .8 3 2.8 3 5.5",
  chart: "M4 20V4M4 20h16M8 17v-5M12.5 17V8M17 17v-8",
  exit: "M14 8V4H4v16h10v-4M9 12h11M17 8.5 20.5 12 17 15.5",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6 6 18",
  check: "M5 12.5 10 17.5 19 7",
  lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  play: "M8 5.5v13l11-6.5-11-6.5Z",
  book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM8 7h7",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  tick: "M4 4h16v16H4zM8 12l3 3 5-6",
  rocket: "M12 15 9 12c1-4 4-8 10-9-1 6-5 9-9 10ZM9 12l-4 1 2-4M12 15l-1 4 4-2M6 18l-2 2",
  folder: "M3 6h6l2 2h10v11H3z",
  help: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4l2-2ZM10 20a2 2 0 0 0 4 0",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4",
  panel: "M4 4h16v16H4zM9.5 4v16",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  updown: "M8 9l4-4 4 4M8 15l4 4 4-4",
  archive: "M3 5h18v4H3zM5 9v11h14V9M10 13h4",
  star: "M12 4l2.4 5 5.6.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.6-.8Z",
  chat: "M4 5h16v11H9l-5 4V5Z",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  chevron: "M6 9l6 6 6-6",
  pin: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21ZM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
};

export type IconName = keyof typeof paths;

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}
