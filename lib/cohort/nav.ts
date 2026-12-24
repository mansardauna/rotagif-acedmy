"use client";
import { usePathname as useNextPathname, useRouter as useNextRouter } from "next/navigation";

import { COHORT_BASE, to } from "./paths";

export { COHORT_BASE, to };

// The current page, as a path inside the portal ("/cohort/learn/x" gives "/learn/x").
export function usePathname(): string {
  const path = useNextPathname() || "/";
  if (path === COHORT_BASE) return "/";
  return path.startsWith(`${COHORT_BASE}/`) ? path.slice(COHORT_BASE.length) : path;
}

// next/navigation's router, with portal paths placed under /cohort.
export function useRouter() {
  const router = useNextRouter();
  return {
    ...router,
    push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(to(href), options),
    replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(to(href), options),
  };
}

// Leaves the page for another portal page (a full load, as location.assign does).
export const go = (href: string) => location.assign(to(href));
export const goInstead = (href: string) => location.replace(to(href));
