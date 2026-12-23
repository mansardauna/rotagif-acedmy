"use client";
import { usePathname as useNextPathname } from "next/navigation";

// The learning pages live under /academy on rotagif.com. Their code is written with paths from
// the root of the learning app ("/dashboard", "/courses/x"), and these helpers add or strip the base,
// so links and checks of the current page keep working unchanged.
export const LMS_BASE = "/academy";

export function to(href: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || href === LMS_BASE || href.startsWith(`${LMS_BASE}/`)) return href;
  if (href === "/") return LMS_BASE;
  if (href.startsWith("/#") || href.startsWith("/?")) return LMS_BASE + href.slice(1);
  return LMS_BASE + href;
}

// The current page, as a path inside the learning app ("/academy/courses/x" gives "/courses/x").
export function usePathname(): string {
  const path = useNextPathname() || "/";
  if (path === LMS_BASE) return "/";
  return path.startsWith(`${LMS_BASE}/`) ? path.slice(LMS_BASE.length) : path;
}
