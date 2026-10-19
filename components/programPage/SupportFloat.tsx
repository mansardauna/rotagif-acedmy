"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/**
 * A donate button that stays on screen while a visitor reads the page, so
 * supporting the program is always one tap away.
 */
export default function SupportFloat({ label, href }: { label: string; href: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Shown after the top of the page, and tucked away again once the closing
    // section (which has its own round donate button) and footer are in view.
    const onScroll = () => {
      const distanceToBottom = document.documentElement.scrollHeight - (window.scrollY + window.innerHeight);
      setVisible(window.scrollY > 480 && distanceToBottom > 1150);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`fixed bottom-5 left-1/2 z-40 -translate-x-1/2 transition-all duration-300 ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"
      }`}
    >
      <Link
        href={href}
        tabIndex={visible ? 0 : -1}
        className="relative inline-flex items-center whitespace-nowrap rounded-full bg-secondary px-7 py-3.5 text-base font-semibold text-white shadow-xl shadow-secondary/40 ring-4 ring-white/80 transition-colors hover:bg-secondary/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary"
      >
        <span className="absolute inset-0 -z-10 rounded-full bg-secondary/40 motion-safe:animate-ping" aria-hidden="true" />
        {label}
      </Link>
    </div>
  );
}
