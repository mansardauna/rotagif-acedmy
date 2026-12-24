"use client";
import Image from "next/image";
import Link from "./Link";
import { to, usePathname } from "@/lib/cohort/nav";
import { createContext, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/cohort/api";
import Icon, { type IconName } from "./Icon";
import SiteHeader from "@/components/globalComp/Header";
import SiteFooter from "@/components/globalComp/Footer";

type User = { firstName: string; lastName: string; mfaRequired: boolean; roles: string[] };
type MyCohort = { id: string; name: string; programme: string };

// Pages anyone can open without signing in. They get the public website, not the side rail.
const PUBLIC = ["/", "/cohorts", "/application", "/pay", "/activate", "/showcase", "/verify", "/login", "/forgot", "/reset", "/consent", "/privacy"];
// Sign-in pages with the pink side panel, which carries its own logo.
const SPLIT = ["/login", "/activate"];
export const ROLE_NAMES: Record<string, string> = {
  admin: "Administrator",
  manager: "Programme Manager",
  facilitator: "Facilitator",
  editor: "Content Editor",
  viewer: "Report Viewer",
  safeguarding: "Child Protection Officer",
  finance: "Finance",
  learner: "Learner",
};

type NavItem = { href: string; label: string; exact?: boolean; also?: string[] };
type Section = { key: string; label: string; title: string; icon: IconName; items: NavItem[] };

const Viewer = createContext<User | null>(null);
export const useViewer = () => useContext(Viewer);

export const Brand = () => (
  <Link href="/" className="flex items-center gap-2.5">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-white"><Image src="/cohort/logo.png" alt="" width={26} height={28} priority /></span>
    <span className="font-display text-[1.05rem] leading-none text-plum">ROTAGI<span className="block pt-1 font-sans text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-brand">Cohorts</span></span>
  </Link>
);

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // undefined while the first check runs, so the rail does not flash the wrong links.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [cohorts, setCohorts] = useState<MyCohort[]>([]);
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const open = openAt === path;

  useEffect(() => {
    api<{ user: User }>("/auth/me")
      .then((r) => {
        setUser(r.user);
        if (r.user.roles.includes("learner")) api<{ cohorts: MyCohort[] }>("/learn/cohorts").then((c) => setCohorts(c.cohorts)).catch(() => setCohorts([]));
      })
      // Only a real "not signed in" answer, or a failure on the very first check, shows the signed-out view.
      // A passing network or server error must not make a signed-in person look signed out.
      .catch((e) => setUser((prev) => (prev === undefined || (e instanceof ApiError && e.status === 401) ? null : prev)));
  }, [path]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenAt(null); setMenu(false); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  const isPublic = PUBLIC.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));
  if (isPublic || user === null) return <Viewer.Provider value={user ?? null}><Website path={path} signedIn={Boolean(user)}>{children}</Website></Viewer.Provider>;
  if (!user) return <div className="lms"><p role="status" className="kicker grid min-h-screen place-items-center">Loading…</p></div>;

  const has = (...roles: string[]) => !user.mfaRequired && roles.some((r) => user.roles.includes(r));
  const staffRole = Object.keys(ROLE_NAMES).find((r) => user.roles.includes(r)) ?? "learner";
  const roleName = ROLE_NAMES[staffRole];
  // The cohort in the address, or the learner's first one.
  const current = path.match(/^\/learn\/([0-9a-f]{24})/)?.[1] ?? cohorts[0]?.id;
  const cohort = cohorts.find((c) => c.id === current);
  const base = current ? `/learn/${current}` : "";

  // The rail shows one icon per area. An area with several pages shows them as tabs above the page.
  const it = (href: string, label: string, exact = false, also: string[] = []): NavItem => ({ href, label, exact, also });
  const sections: Section[] = [
    ...(cohort ? [
      { key: "overview", label: "Overview", title: cohort.programme, icon: "home" as const, items: [it(base, "Overview", true)] },
      { key: "training", label: "Training", title: "My training", icon: "book" as const, items: [it(`${base}/training`, "My training"), it(`${base}/sessions`, "Sessions"), it(`${base}/resources`, "Resources")] },
      { key: "attendance", label: "Attendance", title: "Attendance", icon: "tick" as const, items: [it(`${base}/attendance`, "Attendance")] },
      { key: "progress", label: "Progress", title: "Progress", icon: "chart" as const, items: [it(`${base}/progress`, "Progress", false, [`${base}/tasks/`])] },
      { key: "project", label: "Project", title: "My project", icon: "rocket" as const, items: [it(`${base}/project`, "My project")] },
      { key: "certificate", label: "Certificate", title: "Certificate", icon: "award" as const, items: [it(`${base}/certificate`, "Certificate")] },
      { key: "help", label: "Help", title: "Help", icon: "help" as const, items: [it(`${base}/help`, "Help")] },
    ] : []),
    ...(user.roles.includes("learner") && !cohort ? [{ key: "mine", label: "Cohorts", title: "My cohorts", icon: "home" as const, items: [it("/dashboard", "My cohorts")] }] : []),
    ...(user.mfaRequired ? [{ key: "locked", label: "Unlock", title: `${roleName} tools`, icon: "lock" as const, items: [it("/security", "Locked: set up two-step sign-in")] }] : []),
    ...(has("admin", "manager", "facilitator", "editor") ? [
      { key: "today", label: "Today", title: "Today", icon: "bell" as const, items: [it("/staff", "Today", true)] },
      { key: "manage", label: "Cohorts", title: "Cohorts", icon: "grid" as const, items: [it("/manage", "Cohorts")] },
    ] : []),
    ...(has("admin", "finance") ? [{ key: "finance", label: "Payments", title: "Finance", icon: "card" as const, items: [it("/finance", "Payments")] }] : []),
    ...(has("admin", "manager", "viewer") ? [{ key: "reports", label: "Reports", title: "Reporting", icon: "chart" as const, items: [it("/reports", "Programme reports")] }] : []),
    ...(has("admin", "manager") ? [{ key: "desk", label: "Help desk", title: "Help requests", icon: "inbox" as const, items: [it("/help-desk", "Help requests")] }] : []),
    ...(has("admin") ? [{ key: "admin", label: "Admin", title: "Administration", icon: "people" as const, items: [it("/admin/users", "Accounts"), it("/admin/audit", "Audit log")] }] : []),
    ...(has("safeguarding") ? [{ key: "protect", label: "Concerns", title: "Child protection", icon: "shield" as const, items: [it("/child-protection", "Concerns")] }] : []),
  ];
  const support: Section[] = [
    ...(!user.mfaRequired && staffRole !== "learner" ? [{ key: "security", label: "Security", title: "Sign-in security", icon: "lock" as const, items: [it("/security", "Sign-in security")] }] : []),
    { key: "concern", label: "Report", title: "Report a concern", icon: "flag", items: [it("/concern", "Report a concern")] },
  ];
  const matches = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`)) || Boolean(i.also?.some((p) => path.startsWith(p)));
  const all = [...sections, ...support];
  // The longest matching link wins, so /learn/x/tasks/y belongs to Progress and not to the Overview.
  const best = all.flatMap((sec) => sec.items.filter(matches).map((i) => ({ sec, len: i.href.length }))).sort((a, b) => b.len - a.len)[0];
  const active = best?.sec;

  const railLink = (sec: Section) => (
    <li key={sec.key}>
      <Link href={sec.items[0].href} title={sec.title} onClick={() => setOpenAt(null)} aria-current={active?.key === sec.key ? "page" : undefined} className="rail-link">
        <Icon name={sec.icon} /><span>{sec.label}</span>
      </Link>
    </li>
  );

  return (
    <Viewer.Provider value={user}>
    <div className="lms lms-app min-h-screen bg-white lg:pl-[76px] print:pl-0">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>

      <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white/90 px-4 text-plum backdrop-blur lg:hidden print:hidden">
        <Brand />
        <button className="grid size-11 place-items-center" aria-label="Menu" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpenAt(open ? null : path)}><Icon name={open ? "close" : "menu"} /></button>
      </div>
      {open && <div className="fixed inset-0 top-14 z-30 bg-plum/30 backdrop-blur-[1px] lg:hidden" onClick={() => setOpenAt(null)} aria-hidden="true" />}

      <aside id="sidebar" className={`fixed bottom-0 left-0 top-14 z-40 flex w-[76px] flex-col border-r border-line bg-white lg:top-0 print:hidden ${open ? "" : "max-lg:hidden"}`}>
        <Link href="/dashboard" className="mx-auto mt-4 grid size-10 place-items-center max-lg:hidden" aria-label="ROTAGI Cohorts home"><Image src="/cohort/logo.png" alt="" width={34} height={36} priority /></Link>
        <nav aria-label="Main" className="mt-3 flex-1 overflow-y-auto lg:mt-5">
          <ul className="grid">{sections.map(railLink)}</ul>
        </nav>
        <div className="grid gap-1 border-t border-line pt-2">
          <ul className="grid" aria-label="Support">{support.map(railLink)}</ul>
          <div className="relative mb-4 mt-1 grid place-items-center">
            <button type="button" aria-label={`Account: ${user.firstName} ${user.lastName}`} aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu((v) => !v)} className="grid size-9 place-items-center rounded-full bg-brand text-sm font-semibold text-white ring-2 ring-white ring-offset-1 ring-offset-line hover:bg-brand-dark">
              {user.firstName[0]}{user.lastName[0]}
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-40" aria-hidden="true" onClick={() => setMenu(false)} />
                <div role="dialog" aria-label="Account" className="absolute bottom-0 left-[64px] z-50 w-64 rounded-xl border border-line bg-white p-3 shadow-[0_16px_40px_-12px_rgb(16_24_40/0.25)]">
                  <div className="flex items-center gap-3 px-1">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-white" aria-hidden="true">{user.firstName[0]}{user.lastName[0]}</span>
                    <p className="min-w-0 text-sm leading-tight"><b className="block truncate font-semibold text-plum">{user.firstName} {user.lastName}</b><span className="text-xs text-ink/70">{roleName}</span></p>
                  </div>
                  {cohorts.length > 1 && (
                    <label className="mt-3 block px-1 text-xs font-medium text-ink/70">
                      Cohort
                      <select className="field !mt-1 !min-h-9 !py-1 text-sm" value={current} onChange={(e) => location.assign(to(`/learn/${e.target.value}`))}>
                        {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </label>
                  )}
                  <button className="mt-3 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-line bg-white text-sm font-semibold text-plum hover:border-brand/40 hover:bg-blush" onClick={() => api("/auth/logout", "POST", {}).then(() => location.assign(to("/login")))}>
                    <Icon name="exit" size={18} />Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </aside>

      {user.mfaRequired && path !== "/security" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-b border-brand/20 bg-blush px-5 py-3 text-sm sm:px-10 print:hidden">
          <p><b className="text-plum">Your {roleName} tools are locked.</b> Set up two-step sign-in to unlock them. It takes about a minute with an authenticator app.</p>
          <Link href="/security" className="btn-quiet !min-h-9 !py-1 text-sm">Set up now →</Link>
        </div>
      )}
      {active && active.items.length > 1 && (
        <nav aria-label={active.title} className="border-b border-line bg-white print:hidden">
          <div className="page flex items-center gap-1 overflow-x-auto !py-2.5">
            <span className="mr-3 shrink-0 text-xs font-semibold uppercase tracking-[0.12em] text-ink/60">{active.title}</span>
            {active.items.map((i) => (
              <Link key={i.href} href={i.href} aria-current={matches(i) ? "page" : undefined} className="shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium text-ink hover:bg-mist hover:text-plum aria-[current=page]:bg-pale aria-[current=page]:font-semibold aria-[current=page]:text-brand-dark">{i.label}</Link>
            ))}
          </div>
        </nav>
      )}
      <main id="main">{children}</main>
    </div>
    </Viewer.Provider>
  );
}

function Website({ path, signedIn, children }: { path: string; signedIn: boolean; children: React.ReactNode }) {
  // Only the cohorts landing page carries the main website's header and footer, as in the academy.
  if (path === "/") {
    return (
      <>
        <SiteHeader />
        <main id="main" className="lms flex min-h-screen flex-col bg-white pt-20 lg:pt-24">
          {children}
          <p className="wrap mt-16 border-t border-line py-5 text-sm">Worried about something? <Link href="/concern" className="link">Report a concern</Link></p>
        </main>
        <SiteFooter />
      </>
    );
  }
  return (
    <main id="main" className="lms flex min-h-screen flex-col bg-white">
      {!SPLIT.some((p) => path === p || path.startsWith(`${p}/`)) && (
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-6 print:hidden">
          <Brand />
          <div className="flex items-center gap-5 text-sm font-semibold">
            <Link href="/showcase" className="text-plum hover:text-brand-dark">Showcase</Link>
            {signedIn ? <Link href="/dashboard" className="btn">My dashboard</Link> : <Link href="/login" className="text-brand-dark hover:underline">Sign in</Link>}
            <Link href="/" className="text-brand-dark hover:underline">← Cohorts home</Link>
          </div>
        </div>
      )}
      <div className="flex flex-1 flex-col">{children}</div>
      {!SPLIT.some((p) => path === p || path.startsWith(`${p}/`)) && <p className="wrap mt-16 border-t border-line py-5 text-sm print:hidden">Worried about something? <Link href="/concern" className="link">Report a concern</Link></p>}
    </main>
  );
}
