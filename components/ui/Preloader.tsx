import Image from "next/image";

// The ROTAGI preloader, used everywhere a page or a part of one is loading.
// - "page": fills the screen (a route loading, a dashboard checking who is signed in).
// - "block": sits in the flow of a page (a list or a panel waiting for its data).
// It fades in only after a short wait, so a fast load never flashes it, and keeps still when the device asks for
// reduced motion. Screen readers hear the label once, politely. The site's accessibility widget sets font sizes on
// elements before React hydrates, so each element here expects that (suppressHydrationWarning).
export default function Preloader({ label = "Loading", variant = "block", className = "" }: { label?: string; variant?: "page" | "block"; className?: string }) {
  const page = variant === "page";
  return (
    <div role="status" suppressHydrationWarning aria-live="polite" className={`rp ${page ? "rp-page" : "rp-block"} ${className}`}>
      <div className="rp-mark" suppressHydrationWarning aria-hidden="true">
        <span className="rp-halo" suppressHydrationWarning />
        <span className="rp-halo rp-halo-2" suppressHydrationWarning />
        <svg className="rp-ring" viewBox="0 0 100 100">
          <defs>
            <linearGradient id="rp-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#f39ac8" />
              <stop offset="1" stopColor="#d62d88" />
            </linearGradient>
          </defs>
          <circle cx="50" cy="50" r="44" className="rp-track" />
          <circle cx="50" cy="50" r="44" className="rp-arc" stroke="url(#rp-grad)" />
        </svg>
        <span className="rp-dot" suppressHydrationWarning />
        <span className="rp-logo" suppressHydrationWarning><Image src="/logo.png" alt="" width={page ? 40 : 28} height={page ? 42 : 30} priority /></span>
      </div>
      {page && <p className="rp-word" suppressHydrationWarning>ROTAGI</p>}
      <p className="rp-label" suppressHydrationWarning>{label}<span className="rp-dots" suppressHydrationWarning><i suppressHydrationWarning>.</i><i suppressHydrationWarning>.</i><i suppressHydrationWarning>.</i></span></p>
      {page && <span className="rp-bar" suppressHydrationWarning aria-hidden="true"><span suppressHydrationWarning /></span>}
    </div>
  );
}
