"use client";
import { usePathname as useNextPathname } from "next/navigation";
import { LMS_BASE } from "./paths";

// The path helpers live in ./paths so server pages can use them; client code may keep importing them from here.
export { LMS_BASE, to } from "./paths";

// The current page, as a path inside the learning app ("/academy/courses/x" gives "/courses/x").
export function usePathname(): string {
  const path = useNextPathname() || "/";
  if (path === LMS_BASE) return "/";
  return path.startsWith(`${LMS_BASE}/`) ? path.slice(LMS_BASE.length) : path;
}
