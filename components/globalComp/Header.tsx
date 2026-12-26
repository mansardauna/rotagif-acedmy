"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";

// The site header: this copy of the site holds only ROTAGI Academy and the cohort portal.
const LINKS = [
  // ROTAGI Academy holds two programmes, named as management set them.
  { label: "Pathways (Self-Paced)", href: "/academy/programs" },
  { label: "SHE Tech Skills (Cohorts)", href: "/cohort" },
];

export default function Header() {
  const path = usePathname() || "/";
  const [open, setOpen] = useState(false);
  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  return (
    <header className="fixed left-0 right-0 top-0 z-50 border-b border-black/5 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-11/12 items-center justify-between gap-6 px-4 py-3 md:px-10">
        <Link href="/" aria-label="ROTAGI home" className="shrink-0 transition-opacity hover:opacity-80">
          <Image src="/logo.png" alt="ROTAGI" width={120} height={50} className="h-12 w-auto object-contain" priority />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
              className={`text-sm font-medium uppercase transition-colors hover:text-secondary ${active(l.href) ? "text-secondary" : "text-gray-700"}`}>
              {l.label}
            </Link>
          ))}
          <Link href="/login" className="rounded-full bg-secondary px-6 py-2.5 text-sm font-semibold uppercase text-white transition-colors hover:bg-secondary/90">Sign in</Link>
        </nav>
        <button type="button" className="grid size-10 place-items-center rounded-full text-gray-800 md:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen((v) => !v)}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>
      {open && (
        <nav id="mobile-menu" aria-label="Mobile" className="grid gap-1 border-t border-black/5 bg-white px-6 pb-6 pt-3 md:hidden">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-lg font-medium text-gray-900 hover:bg-pink-50">{l.label}</Link>
          ))}
          <Link href="/cohort/login" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 text-lg font-medium text-gray-900 hover:bg-pink-50">SHE Tech Skills sign-in</Link>
          <Link href="/login" onClick={() => setOpen(false)} className="mt-2 rounded-full bg-secondary px-6 py-3 text-center font-semibold uppercase text-white">Pathways sign-in</Link>
        </nav>
      )}
    </header>
  );
}
