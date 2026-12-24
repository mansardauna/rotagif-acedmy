// The learning pages live under /academy on rotagif.com. Their code is written with paths from
// the root of the learning app ("/dashboard", "/courses/x"), and to() adds the base, so links keep working unchanged.
// No "use client" here: server pages (privacy, terms) call to() while they are prerendered.
export const LMS_BASE = "/academy";

// Signing in and signing up live at rotagif.com's own /login and /signup, outside /academy.
const SITE_PAGES: Record<string, string> = { "/login": "/login", "/register": "/signup" };

export function to(href: string): string {
  const cut = href.search(/[?#]/);
  const page = cut < 0 ? href : href.slice(0, cut);
  if (SITE_PAGES[page]) return SITE_PAGES[page] + (cut < 0 ? "" : href.slice(cut));
  if (!href.startsWith("/") || href.startsWith("//") || href === LMS_BASE || href.startsWith(`${LMS_BASE}/`)) return href;
  if (href === "/") return LMS_BASE;
  if (href.startsWith("/#") || href.startsWith("/?")) return LMS_BASE + href.slice(1);
  return LMS_BASE + href;
}
