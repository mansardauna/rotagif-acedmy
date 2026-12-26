"use client";
import Preloader from "@/components/ui/Preloader";
import Image from "next/image";
import Link from "@/components/lms/Link";
import { to, usePathname } from "@/lib/lms/nav";
import { createContext, useContext, useEffect, useState } from "react";
import { api, ApiError } from "@/lib/lms/api";
import Tour, { tourSeen, type TourStep } from "./Tour";
import { useWelcomeVideo, type WelcomeMedia } from "./WelcomeVideo";
import Icon, { type IconName } from "./Icon";
import SiteHeader from "@/components/globalComp/Header";
import SiteFooter from "@/components/globalComp/Footer";
import { silentSiteSignIn, skipSiteSignIn } from "@/lib/lms/site";

export type User = { id: string; firstName: string; lastName: string; email?: string; username?: string; mfaRequired: boolean; mfaEnabled?: boolean; roles: string[]; linkedSite?: boolean; pathway?: string | null };

// The side menu is for signed-in people. Visitors, and the account screens, get the public website.
// Settings has a "take the tour again" button; it asks the shell to start the tour.
export const TOUR_EVENT = "rotagi-academy-tour";

const PUBLIC_ONLY = ["/login", "/register", "/join", "/forgot", "/reset", "/consent", "/verify", "/terms", "/privacy", "/programs"];
// Only roles that can be given and do something. There is no separate Assessor: the course instructor marks work.
export const ROLE_NAMES: Record<string, string> = { admin: "Administrator", publisher: "Course Approver", author: "Instructor", safeguarding: "Child Protection Officer", viewer: "Report Viewer", learner: "Learner" };

// Sign-in pages with the pink side panel, which carries its own logo.
const SPLIT = ["/login", "/register", "/join"];

type NavItem = { href: string; label: string; also: string[] };
type Section = { key: string; label: string; title: string; icon: IconName; items: NavItem[] };

const Viewer = createContext<User | null>(null);
export const useViewer = () => useContext(Viewer);

const Brand = () => (
  <Link href="/" className="flex items-center gap-2.5">
    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-white"><Image src="/lms/logo.png" alt="" width={26} height={28} priority /></span>
    <span className="font-display text-[1.05rem] leading-none text-plum">ROTAGI<span className="block pt-1 font-sans text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-brand">Academy</span></span>
  </Link>
);

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  // undefined while the first check is running, so the menu does not flash the signed-out links.
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [picked, setPicked] = useState("");
  const [menu, setMenu] = useState(false);
  const [touring, setTouring] = useState(false);
  const welcome = useWelcomeVideo();
  const open = openAt === path;

  useEffect(() => {
    api<{ user: User }>("/auth/me").then((r) => setUser(r.user)).catch(async (e) => {
      // Signed in on rotagif.com but not here yet: use that sign-in, if this person already has an academy account.
      const shared = e instanceof ApiError && e.status === 401 && !PUBLIC_ONLY.includes(path) ? await silentSiteSignIn<User>() : null;
      if (shared) return setUser(shared);
      setUser((prev) => (prev === undefined || (e instanceof ApiError && e.status === 401) ? null : prev));
    });
  }, [path]);
  useEffect(() => {
    const replay = () => setTouring(true);
    window.addEventListener(TOUR_EVENT, replay);
    return () => window.removeEventListener(TOUR_EVENT, replay);
  }, []);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpenAt(null); setMenu(false); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  // First visit for this person and role: show the tour once the page has drawn.
  const tourWho = user ? `${user.id}:${user.roles.join("+")}` : "";
  useEffect(() => {
    if (!tourWho || user?.mfaRequired || tourSeen(tourWho)) return;
    const t = setTimeout(() => setTouring(true), 900);
    return () => clearTimeout(t);
  }, [tourWho, user?.mfaRequired]);

  const publicOnly = PUBLIC_ONLY.some((p) => path === p || path.startsWith(`${p}/`));
  if (publicOnly || user === null) return <Viewer.Provider value={user ?? null}><Website path={path}>{children}</Website></Viewer.Provider>;
  // Wait for the sign-in check, so a signed-in person never sees the public site flash by, or the reverse.
  if (!user) return <Preloader variant="page" label="Opening the academy" />;

  const has = (role: string) => !user.mfaRequired && user.roles.includes(role);
  // Each role gets its own part of the menu, named for the job.
  const courses = ["/manage/courses/", "/manage/lessons/"];
  const staffRole = Object.keys(ROLE_NAMES).find((r) => user.roles.includes(r));
  const roleName = ROLE_NAMES[staffRole || "learner"];

  // The rail shows one icon per area. An area with several pages shows them as tabs above the page.
  const it = (href: string, label: string, also: string[] = []): NavItem => ({ href, label, also });
  const sections: Section[] = [
    { key: "home", label: "Dashboard", title: "Dashboard", icon: "home", items: [it("/dashboard", "Dashboard")] },
    { key: "explore", label: "Courses", title: "Explore courses", icon: "search", items: [it("/", "Explore available courses", ["/courses/", "/lessons/"])] },
    { key: "certs", label: "Certificates", title: "Certificates", icon: "award", items: [it("/certificates", "Certificates", ["/certificates/"])] },
    ...(user.mfaRequired ? [{ key: "locked", label: "Unlock", title: `${roleName} tools`, icon: "lock" as const, items: [it("/security", "Locked: set up two-step sign-in")] }] : []),
    ...(has("author") ? [{ key: "teach", label: "Teach", title: "My teaching", icon: "pencil" as const, items: [
      it("/manage", "My courses", courses), it("/manage/submissions", "Assignments to review", ["/manage/submissions/"]), it("/manage/register", "Content register", ["/manage/register/"]),
    ] }] : []),
    ...(has("publisher") ? [{ key: "approve", label: "Approve", title: "Course approval", icon: "check" as const, items: [
      it("/manage", "Review and release", courses), ...(!has("author") ? [it("/manage/register", "Content register", ["/manage/register/"])] : []),
    ] }] : []),
    ...(has("admin") ? [{ key: "admin", label: "Admin", title: "Administration", icon: "people" as const, items: [
      it("/admin/users", "Accounts", ["/admin/users/"]), it("/admin/duplicates", "Duplicate learners"), it("/admin/audit", "Audit log"), it("/admin/settings", "Academy settings"),
      it("/manage", "All courses", courses), it("/manage/submissions", "All assignments", ["/manage/submissions/"]),
      ...(!has("author") && !has("publisher") ? [it("/manage/register", "Content register", ["/manage/register/"])] : []),
    ] }] : []),
    ...(has("admin") || has("viewer") ? [{ key: "reports", label: "Reports", title: "Reporting", icon: "chart" as const, items: [it("/reports", "Programme reports")] }] : []),
    ...(has("safeguarding") ? [{ key: "protect", label: "Concerns", title: "Child protection", icon: "inbox" as const, items: [it("/child-protection", "Concerns", ["/child-protection/"])] }] : []),
  ];
  const support: Section[] = [
    // Everyone's own settings. Staff also find their two-step sign-in here.
    { key: "settings", label: "Settings", title: "Settings", icon: "gear", items: [
      it("/settings", "Your settings"), it("/notifications", "Email settings"),
      ...(!user.mfaRequired && user.roles.some((r) => r !== "learner") ? [it("/security", "Sign-in security")] : []),
    ] },
    { key: "concern", label: "Report", title: "Report a concern", icon: "flag", items: [it("/concern", "Report a concern")] },
  ];
  const matches = (i: NavItem) => path === i.href || i.also.some((p) => path.startsWith(p));
  const all = [...sections, ...support];
  // Several areas share pages (an administrator who also teaches reaches /manage from both): keep the one last chosen.
  const active = all.find((sec) => sec.key === picked && sec.items.some(matches)) ?? all.find((sec) => sec.items.some(matches));

  const railLink = (sec: Section) => (
    <li key={sec.key}>
      <Link href={sec.items[0].href} title={sec.title} data-tour={`rail-${sec.key}`} onClick={() => { setPicked(sec.key); setOpenAt(null); }} aria-current={active?.key === sec.key ? "page" : undefined} className="rail-link">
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
        <Link href="/dashboard" className="mx-auto mt-4 grid size-10 place-items-center max-lg:hidden" aria-label="ROTAGI Academy home"><Image src="/lms/logo.png" alt="" width={34} height={36} priority /></Link>
        <nav aria-label="Main" className="mt-3 flex-1 overflow-y-auto lg:mt-5">
          <ul className="grid">{sections.map(railLink)}</ul>
        </nav>
        <div className="grid gap-1 border-t border-line pt-2">
          <ul className="grid" aria-label="Support">{support.map(railLink)}</ul>
          <div className="relative mb-4 mt-1 grid place-items-center">
            <button type="button" data-tour="account" aria-label={`Account: ${user.firstName} ${user.lastName}`} aria-expanded={menu} aria-haspopup="true" onClick={() => setMenu((v) => !v)} className="grid size-9 place-items-center rounded-full bg-brand text-sm font-semibold text-white ring-2 ring-white ring-offset-1 ring-offset-line hover:bg-brand-dark">
              {user.firstName[0]}{user.lastName[0]}
            </button>
            {menu && (
              <>
                <div className="fixed inset-0 z-40" aria-hidden="true" onClick={() => setMenu(false)} />
                <div role="dialog" aria-label="Account" className="absolute bottom-0 left-[64px] z-50 w-60 rounded-xl border border-line bg-white p-3 shadow-[0_16px_40px_-12px_rgb(16_24_40/0.25)]">
                  <div className="flex items-center gap-3 px-1">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-white" aria-hidden="true">{user.firstName[0]}{user.lastName[0]}</span>
                    <p className="min-w-0 text-sm leading-tight"><b className="block truncate font-semibold text-plum">{user.firstName} {user.lastName}</b><span className="text-xs text-ink/70">{roleName}</span></p>
                  </div>
                  <button type="button" className="mt-3 flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-sm font-medium text-plum hover:bg-blush" onClick={() => { setMenu(false); setTouring(true); }}>
                    <Icon name="play" size={16} />Take the tour again
                  </button>
                  <Link href="/settings" onClick={() => setMenu(false)} className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-sm font-medium text-plum hover:bg-blush">
                    <Icon name="gear" size={16} />Settings
                  </Link>
                  <button className="mt-1 flex min-h-9 w-full items-center justify-center gap-2 rounded-lg border border-line bg-white text-sm font-semibold text-plum hover:border-brand/40 hover:bg-blush" onClick={() => { skipSiteSignIn(); api("/auth/logout", "POST", {}).then(() => location.assign(to("/login"))); }}>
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
      <Tour who={tourWho} steps={tourSteps(user.firstName, sections.map((x) => x.key), welcome)} open={touring} onClose={() => setTouring(false)} />
    </div>
    </Viewer.Provider>
  );
}

// The tour's steps. Only areas this person has are included; the tour also skips anything not on screen.
const AREA_STEPS: Record<string, Omit<TourStep, "target">> = {
  home: { title: "Your dashboard", body: "Start here every time. It shows where you left off, your progress and anything waiting for you." },
  explore: { title: "Explore courses", body: "Browse every course open to you, filter by pathway and join with one click." },
  certs: { title: "Certificates", body: "Finish a course and its certificate appears here, with a code anyone can check." },
  teach: { title: "Teach", body: "Write lessons, add YouTube videos and quizzes, follow your learners and review the work they send." },
  approve: { title: "Approve", body: "New and changed lessons wait here until you check and release them to learners." },
  admin: { title: "Administration", body: "Accounts, duplicate learners, the audit log and every course on the platform." },
  reports: { title: "Reports", body: "Programme figures from sign-up to certificate, by course and age group, with exports." },
  protect: { title: "Child protection", body: "Every concern raised on the platform comes here first. Assess, assign and record what you did." },
};

function tourSteps(name: string, areas: string[], welcome: WelcomeMedia | null): TourStep[] {
  return [
    welcome
      ? { title: `Welcome to ROTAGI Academy, ${name}!`, body: "Watch this short video on how the academy works, then we will show you around.", video: welcome }
      : { title: `Welcome to ROTAGI Academy, ${name}!`, body: "Here is a quick look around so you always know where things are. It takes under a minute." },
    ...areas.filter((a) => AREA_STEPS[a]).map((a) => ({ target: `rail-${a}`, ...AREA_STEPS[a] })),
    { target: "progress", title: "Learning activities", body: "These charts show how much of each course you have done. They fill up as you finish lessons." },
    { target: "badges", title: "Streaks and badges", body: "Learn at least once a week to grow your streak, and earn a badge for each pathway stage you finish." },
    { target: "rail-settings", title: "Settings", body: "Change your name, password, emails and data saver here. You can also take this tour again from Settings." },
    { target: "rail-concern", title: "Report a concern", body: "Tell us at any time if something worried you or made you feel unsafe. Only child protection officers can read it." },
    { target: "account", title: "Your account", body: "Sign out here, or take this tour again whenever you like." },
  ];
}

function Website({ path, children }: { path: string; children: React.ReactNode }) {
  // The public front of the academy (Learning Pathways, the pathway pages and the course catalogue) carries the
  // main website's header and footer; every other page stands alone.
  if (path === "/" || path === "/programs" || path.startsWith("/programs/")) {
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
  // Every other academy page stands alone: no website header or footer.
  return (
    <main id="main" className="lms flex min-h-screen flex-col bg-white">
      {!SPLIT.includes(path) && (
        <div className="wrap flex items-center justify-between gap-4 py-6">
          <Brand />
          <Link href="/" className="text-sm font-semibold text-brand-dark hover:underline">← Academy home</Link>
        </div>
      )}
      {children}
    </main>
  );
}
