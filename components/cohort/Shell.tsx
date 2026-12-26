"use client";
import Preloader from "@/components/ui/Preloader";
import Image from "next/image";
import Link from "./Link";
import { to, usePathname } from "@/lib/cohort/nav";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api, ApiError } from "@/lib/cohort/api";
import Icon, { type IconName } from "./Icon";
import SiteHeader from "@/components/globalComp/Header";
import SiteFooter from "@/components/globalComp/Footer";
import Tour, { tourSeen } from "@/components/lms/Tour";
import { learnerSteps, staffSteps, TOUR_DONE, TOUR_START, tourWho } from "./tour";

type User = { firstName: string; lastName: string; username?: string; email?: string; mfaRequired: boolean; roles: string[] };
type MyCohort = { id: string; name: string; programme: string; communityEnabled?: boolean };

// Pages anyone can open without signing in. They get the public website, not the sidebar.
const PUBLIC = ["/", "/apply", "/cohorts", "/application", "/pay", "/activate", "/showcase", "/verify", "/login", "/forgot", "/reset", "/consent", "/privacy"];
// Sign-in pages with the pink side panel, which carries its own logo.
const SPLIT = ["/login", "/activate"];
export const ROLE_NAMES: Record<string, string> = {
  admin: "Admin",
  manager: "Programme Manager",
  facilitator: "Facilitator",
  editor: "Content Editor",
  viewer: "Report Viewer",
  safeguarding: "Child Protection",
  finance: "Finance",
  learner: "Participant",
};

type NavItem = { href: string; label: string; icon: IconName; exact?: boolean; also?: string[]; tour?: string };
type Group = { key: string; label: string; items: NavItem[] };

const Viewer = createContext<User | null>(null);
export const useViewer = () => useContext(Viewer);

export const Brand = () => (
  <Link href="/" className="flex items-center gap-2">
    <Image src="/cohort/logo.png" alt="" width={24} height={26} priority />
    <span className="font-display text-[1.02rem] leading-none text-plum">ROTAGI Academy <span className="text-brand">SHE Tech Skills</span></span>
  </Link>
);

const COLLAPSE_KEY = "cohort-sidebar-collapsed";

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // undefined while the first check runs, so the sidebar does not flash the wrong links.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [cohorts, setCohorts] = useState<MyCohort[]>([]);
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [searching, setSearching] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [touring, setTouring] = useState(false);
  // The tour points at the sidebar on wide screens and at the menu button on phones and tablets.
  const [wide, setWide] = useState(true);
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the browser after the first render
    setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    const media = window.matchMedia("(min-width: 1024px)");
    const sync = () => setWide(media.matches);
    sync();
    media.addEventListener("change", sync);
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpenAt(null); setMenu(false); setSearching(false); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearching((v) => !v); }
    };
    const startTour = () => { setOpenAt(null); setTouring(true); };
    window.addEventListener("keydown", keys);
    window.addEventListener(TOUR_START, startTour);
    return () => { window.removeEventListener("keydown", keys); window.removeEventListener(TOUR_START, startTour); media.removeEventListener("change", sync); };
  }, []);
  // First visit for this person and role: the spotlight tour starts by itself, once.
  const whoForTour = user ? tourWho(user, Object.keys(ROLE_NAMES).find((r) => user.roles.includes(r)) ?? "learner") : "";
  const signedInApp = Boolean(user) && !user?.mfaRequired && !PUBLIC.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));
  useEffect(() => {
    if (!signedInApp || !whoForTour || tourSeen(whoForTour)) return;
    const t = setTimeout(() => setTouring(true), 900);
    return () => clearTimeout(t);
  }, [signedInApp, whoForTour]);
  const endTour = () => { setTouring(false); window.dispatchEvent(new Event(TOUR_DONE)); };
  const toggleCollapsed = () => setCollapsed((v) => { localStorage.setItem(COLLAPSE_KEY, v ? "0" : "1"); return !v; });

  const isPublic = PUBLIC.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(`${p}/`)));
  if (isPublic || user === null) return <Viewer.Provider value={user ?? null}><Website path={path} signedIn={Boolean(user)}>{children}</Website></Viewer.Provider>;
  if (!user) return <Preloader variant="page" label="Opening your cohort" />;

  const has = (...roles: string[]) => !user.mfaRequired && roles.some((r) => user.roles.includes(r));
  const staffRole = Object.keys(ROLE_NAMES).find((r) => user.roles.includes(r)) ?? "learner";
  const roleName = ROLE_NAMES[staffRole];
  const isStaff = staffRole !== "learner";
  // The cohort in the address, or the learner's first one.
  const current = path.match(/^\/learn\/([0-9a-f]{24})/)?.[1] ?? cohorts[0]?.id;
  const cohort = cohorts.find((c) => c.id === current);
  const base = current ? `/learn/${current}` : "";

  const it = (href: string, label: string, icon: IconName, opts: Partial<NavItem> = {}): NavItem => ({ href, label, icon, ...opts });
  const groups: Group[] = [
    ...(cohort ? [{
      key: "learn", label: cohort.programme, items: [
        // Named and ordered as in the approved SHE Tech Skills prototype.
        it(base, "Dashboard", "home", { exact: true, tour: "nav-overview" }),
        it(`${base}/sessions`, "Sessions", "calendar", { tour: "nav-sessions" }),
        it(`${base}/attendance`, "Attendance", "tick", { tour: "nav-attendance" }),
        it(`${base}/progress`, "Tasks", "chart", { also: [`${base}/tasks/`], tour: "nav-progress" }),
        it(`${base}/project`, "Capstone", "rocket", { tour: "nav-project" }),
        ...(cohort.communityEnabled ? [it(`${base}/community`, "Community", "chat")] : []),
        it(`${base}/certificate`, "Certificates", "award"),
        it(`${base}/training`, "Learning content", "book"),
        it(`${base}/resources`, "Resources", "folder"),
        it(`${base}/map`, "Learners’ map", "pin"),
        it(`${base}/help`, "Support", "help", { tour: "nav-help" }),
        it("/settings", "Settings", "bell"),
      ],
    }] : []),
    ...(user.roles.includes("learner") && !cohort ? [{ key: "mine", label: "Learning", items: [it("/dashboard", "Dashboard", "home")] }] : []),
    ...(user.mfaRequired ? [{ key: "locked", label: `${roleName} tools`, items: [it("/security", "Set up two-step sign-in", "lock")] }] : []),
    ...(has("admin", "manager", "facilitator", "editor") ? [{
      key: "programme", label: "Programme", items: [
        it("/staff", "Today", "bell", { exact: true, tour: "nav-today" }),
        it("/manage", "Cohorts", "grid", { tour: "nav-cohorts" }),
        ...(has("admin", "manager") ? [it("/help-desk", "Help desk", "inbox", { tour: "nav-help-desk" })] : []),
        ...(has("admin", "manager", "editor") ? [it("/help-articles", "Help articles", "help", { tour: "nav-help-articles" })] : []),
      ],
    }] : []),
    ...(has("admin", "finance", "manager", "viewer") ? [{
      key: "money", label: "Payments and reports", items: [
        ...(has("admin", "finance") ? [it("/finance", "Payments", "card", { tour: "nav-payments" })] : []),
        ...(has("admin", "manager", "viewer") ? [it("/reports", "Reports", "chart", { tour: "nav-reports" })] : []),
      ],
    }] : []),
    ...(has("safeguarding") ? [{ key: "protect", label: "Safeguarding", items: [it("/child-protection", "Concerns", "shield", { tour: "nav-concerns" })] }] : []),
    ...(has("admin") ? [{
      key: "admin", label: "Administration", items: [
        it("/admin/users", "Accounts", "people"),
        it("/admin/audit", "Audit log", "archive"),
      ],
    }] : []),
  ];
  const support: Group = {
    key: "support", label: "More", items: [
      it("/concern", "Report a concern", "flag"),
      it("/#faq", "FAQs", "help"),
      it("/showcase", "Showcase", "star"),
      ...(isStaff && !user.mfaRequired ? [it("/security", "Sign-in security", "lock")] : []),
    ],
  };
  const all = [...groups, support];
  const matches = (i: NavItem) => (i.exact ? path === i.href : path === i.href || path.startsWith(`${i.href}/`)) || Boolean(i.also?.some((p) => path.startsWith(p)));
  // The longest matching link wins, so /learn/x/tasks/y belongs to Progress and not to the Overview.
  const best = all.flatMap((g) => g.items.filter(matches).map((i) => ({ g, i, len: i.href.length }))).sort((a, b) => b.len - a.len)[0];
  const initials = `${user.firstName[0] ?? ""}${user.lastName[0] ?? ""}`;

  return (
    <Viewer.Provider value={user}>
    <div className={`lms cohort-ui min-h-screen print:pl-0 ${collapsed ? "" : "lg:pl-[248px]"}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      {open && <div className="fixed inset-0 z-30 bg-plum/30 lg:hidden" onClick={() => setOpenAt(null)} aria-hidden="true" />}

      <aside id="sidebar" className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-line bg-white print:hidden ${open ? "" : "max-lg:hidden"} ${collapsed ? "lg:hidden" : ""}`}>
        <div className="flex h-12 items-center justify-between gap-2 px-3">
          <Link href="/dashboard" className="flex items-center gap-2" aria-label="SHE Tech Skills home">
            <Image src="/cohort/logo.png" alt="" width={22} height={24} priority />
            <span className="font-display text-[1rem] leading-none text-plum">SHE <span className="text-brand">Tech Skills</span></span>
          </Link>
          <span className="flex items-center">
            <button type="button" className="side-btn" data-tour={wide ? "search" : undefined} aria-label="Search pages" title="Search (Ctrl K)" onClick={() => setSearching(true)}><Icon name="search" size={16} /></button>
            <button type="button" className="side-btn max-lg:hidden" aria-label="Hide the sidebar" title="Hide the sidebar" onClick={toggleCollapsed}><Icon name="panel" size={16} /></button>
            <button type="button" className="side-btn lg:hidden" aria-label="Close the menu" onClick={() => setOpenAt(null)}><Icon name="close" size={16} /></button>
          </span>
        </div>
        <nav aria-label="Main" className="flex-1 overflow-y-auto px-2 pb-4">
          {all.map((g) => (
            <div key={g.key} className="mt-4">
              <p className="side-label">{g.label}</p>
              <ul className="mt-1 grid gap-px">
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} onClick={() => setOpenAt(null)} data-tour={wide ? i.tour : undefined} aria-current={best?.i === i ? "page" : undefined} className="side-link">
                      <Icon name={i.icon} size={16} /><span className="truncate">{i.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="relative border-t border-line p-2">
          <button type="button" data-tour={wide ? "account" : undefined} aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu((v) => !v)} className="flex w-full items-center gap-2.5 rounded-lg p-2 text-left hover:bg-mist">
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-plum text-xs font-semibold text-white" aria-hidden="true">{initials}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="flex items-center gap-1.5"><b className="truncate text-[13px] font-semibold text-plum">{user.firstName} {user.lastName}</b><span className="shrink-0 rounded bg-pale px-1.5 py-px text-[11px] font-medium text-brand-dark">{roleName}</span></span>
              <span className="block truncate text-xs text-ink/70">{user.email || user.username}</span>
            </span>
            <Icon name="updown" size={14} />
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-40" aria-hidden="true" onClick={() => setMenu(false)} />
              <div role="dialog" aria-label="Account" className="absolute bottom-[calc(100%-4px)] left-2 right-2 z-50 rounded-xl border border-line bg-white p-2 shadow-[0_16px_40px_-12px_rgb(16_24_40/0.25)]">
                {cohorts.length > 1 && (
                  <label className="block px-2 pb-2 text-xs font-medium text-ink/70">
                    Cohort
                    <select className="field !mt-1 !min-h-9 !py-1 text-sm" value={current} onChange={(e) => location.assign(to(`/learn/${e.target.value}`))}>
                      {cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </label>
                )}
                {isStaff && <Link href="/security" onClick={() => setMenu(false)} className="side-link"><Icon name="lock" size={16} />Sign-in security</Link>}
                <Link href="/dashboard" onClick={() => setMenu(false)} className="side-link"><Icon name="home" size={16} />Dashboard</Link>
                <Link href="/settings" onClick={() => setMenu(false)} className="side-link"><Icon name="bell" size={16} />Settings</Link>
                <button className="side-link w-full" onClick={() => { setMenu(false); setOpenAt(null); setTouring(true); }}><Icon name="play" size={16} />Take the tour again</button>
                <button className="side-link w-full" onClick={() => api("/auth/logout", "POST", {}).then(() => location.assign(to("/login")))}>
                  <Icon name="exit" size={16} />Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </aside>

      <header className="cohort-top sticky top-0 z-20 flex h-12 items-center gap-2 border-b border-line px-3 sm:px-5 print:hidden">
        <button type="button" className="side-btn lg:hidden" data-tour={wide ? undefined : "menu"} aria-label="Menu" aria-expanded={open} aria-controls="sidebar" onClick={() => setOpenAt(open ? null : path)}><Icon name="menu" size={18} /></button>
        {collapsed && <button type="button" className="side-btn max-lg:hidden" aria-label="Show the sidebar" title="Show the sidebar" onClick={toggleCollapsed}><Icon name="panel" size={16} /></button>}
        <p className="min-w-0 truncate text-[13px] font-semibold text-plum">
          {best && best.g.key !== "learn" && <span className="font-normal text-ink/70">{best.g.label} / </span>}
          {best?.i.label ?? "SHE Tech Skills"}
        </p>
        <button type="button" className="side-btn ml-auto lg:hidden" data-tour={wide ? undefined : "search"} aria-label="Search pages" onClick={() => setSearching(true)}><Icon name="search" size={16} /></button>
      </header>

      {user.mfaRequired && path !== "/security" && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-b border-brand/20 bg-blush px-5 py-3 text-sm sm:px-10 print:hidden">
          <p><b className="text-plum">Your {roleName} tools are locked.</b> Set up two-step sign-in to unlock them. It takes about a minute with an authenticator app.</p>
          <Link href="/security" className="btn-quiet !min-h-9 !py-1 text-sm">Set up now →</Link>
        </div>
      )}
      <main id="main">{children}</main>
      {searching && <Search groups={all} onClose={() => setSearching(false)} />}
      <Tour who={whoForTour} steps={isStaff && !user.mfaRequired ? staffSteps(user.firstName, roleName) : learnerSteps(user.firstName)} open={touring && !user.mfaRequired} onClose={endTour} />
    </div>
    </Viewer.Provider>
  );
}

// Quick jump to any page in the sidebar (Ctrl K or ⌘K).
function Search({ groups, onClose }: { groups: Group[]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [pick, setPick] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);
  const found = useMemo(() => groups.flatMap((g) => g.items.map((i) => ({ ...i, group: g.label }))).filter((i) => `${i.label} ${i.group}`.toLowerCase().includes(q.trim().toLowerCase())), [groups, q]);
  const go = (href: string) => { onClose(); location.assign(to(href)); };
  return (
    <div className="fixed inset-0 z-50 bg-plum/30 px-4 pt-[12vh]" onClick={onClose}>
      <div role="dialog" aria-label="Search pages" className="mx-auto w-full max-w-lg overflow-hidden rounded-xl border border-line bg-white shadow-[0_24px_60px_-20px_rgb(16_24_40/0.35)]" onClick={(e) => e.stopPropagation()}>
        <label className="flex items-center gap-2 border-b border-line px-4">
          <Icon name="search" size={16} />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setPick(0); }} placeholder="Search pages" aria-label="Search pages" className="h-12 flex-1 bg-transparent text-sm outline-none"
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setPick((p) => Math.min(p + 1, found.length - 1)); }
              if (e.key === "ArrowUp") { e.preventDefault(); setPick((p) => Math.max(p - 1, 0)); }
              if (e.key === "Enter" && found[pick]) go(found[pick].href);
            }} />
        </label>
        <ul className="max-h-80 overflow-y-auto p-2">
          {found.length === 0 && <li className="px-3 py-6 text-center text-sm">No pages match.</li>}
          {found.map((i, n) => (
            <li key={i.href}>
              <button type="button" onMouseEnter={() => setPick(n)} onClick={() => go(i.href)} className={`side-link w-full ${n === pick ? "bg-mist" : ""}`}>
                <Icon name={i.icon} size={16} /><span className="flex-1 text-left">{i.label}</span><span className="text-xs text-ink/60">{i.group}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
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
          <SupportLine />
        </main>
        <SiteFooter />
      </>
    );
  }
  const split = SPLIT.some((p) => path === p || path.startsWith(`${p}/`));
  return (
    <main id="main" className="lms cohort-ui flex min-h-screen flex-col">
      {!split && (
        <div className="border-b border-line bg-white print:hidden">
          <div className="wrap flex flex-wrap items-center justify-between gap-4 py-3">
            <Brand />
            <div className="flex flex-wrap items-center gap-5 text-sm font-semibold">
              <Link href="/#tracks" className="text-plum hover:text-brand-dark">Learning tracks</Link>
              <Link href="/showcase" className="text-plum hover:text-brand-dark">Showcase</Link>
              {signedIn ? <Link href="/dashboard" className="btn !min-h-9 !py-1">Dashboard</Link> : <>
                <Link href="/login" className="text-brand-dark hover:underline">Sign in</Link>
                <Link href="/application" className="text-plum hover:text-brand-dark">Track application</Link>
                <Link href="/apply" className="btn !min-h-9 !py-1">Apply</Link>
              </>}
            </div>
          </div>
        </div>
      )}
      <div className="flex flex-1 flex-col">{children}</div>
      {!split && <SupportLine />}
    </main>
  );
}

// The footer line under every public page, as in the prototype: Report a concern and FAQs.
function SupportLine() {
  return (
    <p className="wrap mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-line py-5 text-sm print:hidden">
      <span className="font-semibold text-plum">Reaching Out to African Girls Initiative</span>
      <Link href="/concern" className="link">Report a concern</Link>
      <Link href="/#faq" className="link">FAQs</Link>
    </p>
  );
}
