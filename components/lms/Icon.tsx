const paths = {
  home: "M3 11 12 4l9 7M5 10v10h5v-6h4v6h5V10",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
  award: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM9 13.5 8 21l4-2 4 2-1-7.5",
  pencil: "M4 20h4L20 8l-4-4L4 16v4ZM14 6l4 4",
  shield: "M12 3 4.5 6v5c0 5 3 8.5 7.5 10 4.500-1.500 7.5-5 7.5-10V6L12 3Z",
  inbox: "M4 5h16v14H4zM4 13h4.500l1.500 2.500h4l1.500-2.500H20",
  flag: "M5 21V4h13l-2.500 4.500L18 13H5",
  people: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM3 20c0-3.500 2.500-6 6-6s6 2.500 6 6M16 11a3 3 0 0 0 0-6M18 14.500c2 .8 3 2.800 3 5.500",
  chart: "M4 20V4M4 20h16M8 17v-5M12.500 17V8M17 17v-8",
  exit: "M14 8V4H4v16h10v-4M9 12h11M17 8.500 20.500 12 17 15.500",
  mail: "M3 6h18v12H3ZM3 7l9 6 9-6",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6 6 18",
  check: "M5 12.500 10 17.500 19 7",
  lock: "M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
  play: "M8 5.500v13l11-6.500-11-6.500Z",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2",
  list: "M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01",
  arrow: "M5 12h14M13 6l6 6-6 6",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4",
  trophy: "M8 4h8v5a4 4 0 0 1-8 0V4ZM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.500 20h7M10 17h4",
};

export type IconName = keyof typeof paths;

export default function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
      <path d={paths[name]} />
    </svg>
  );
}
