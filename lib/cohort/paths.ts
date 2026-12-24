// The cohort portal's pages live under /cohort on rotagif.com. Their code is written with paths from the root of
// the portal ("/dashboard", "/learn/x"), and to() adds the base, so links keep working unchanged.
// No "use client" here: server pages use it too.
export const COHORT_BASE = "/cohort";

export function to(href: string): string {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/cohort-api/") || href === COHORT_BASE || href.startsWith(`${COHORT_BASE}/`) || href.startsWith(`${COHORT_BASE}?`)) return href;
  if (href === "/") return COHORT_BASE;
  if (href.startsWith("/#") || href.startsWith("/?")) return COHORT_BASE + href.slice(1);
  return COHORT_BASE + href;
}
