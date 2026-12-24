"use client";
import Link from "@/components/lms/Link";
import Icon from "./Icon";
import { BarChart, Funnel } from "./Charts";

export type Overview = {
  locked: boolean;
  teaching?: { courses: number; learners: number; toReview: number; unreleased: number };
  approving?: { lessons: number; hidden: number; courses: { id: string; title: string; waiting: number }[] };
  safeguarding?: { open: number; unassessed: number; urgent: number; mine: number };
  reporting?: { registered: number; enrolled: number; completed: number; certified: number };
  administration?: { accounts: number; staff: number; awaitingConsent: number; certificates: number; courses: number; visible: number; toReview: number };
};

type IconName = Parameters<typeof Icon>[0]["name"];
type Tile = [label: string, value: number, href?: string];

// What each staff role does here, shown under the greeting.
const ROLE_NOTES: Record<string, string> = {
  Instructor: "Write lessons, follow your learners and review the work they send.",
  "Course Approver": "Check new lessons and release them to learners when they are ready.",
  Administrator: "Look after accounts, courses and the platform as a whole.",
  "Child Protection Officer": "Every concern raised on the platform comes to you first.",
  "Report Viewer": "See how the programme is doing, in figures.",
};

function Section({ title, icon, tiles, action, children }: { title: string; icon: IconName; tiles: Tile[]; action: [string, string]; children?: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-sans text-[0.95rem] !font-semibold"><span className="grid size-8 place-items-center rounded-full bg-pale text-brand-dark"><Icon name={icon} size={15} /></span>{title}</h2>
        <Link href={action[1]} className="inline-flex items-center gap-1 text-[0.82rem] font-medium text-brand-dark hover:underline">{action[0]} <Icon name="arrow" size={14} /></Link>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map(([label, value, href], i) => {
          const lead = i === 0;
          const inside = (
            <>
              <span className={`font-display text-3xl leading-none sm:text-[2.4rem] ${lead ? "text-white" : "text-plum"}`}>{value}</span>
              <span className={`mt-3 flex items-end justify-between gap-2 text-[0.82rem] ${lead ? "text-white/85" : "text-ink/80"}`}>{label}{href && <Icon name="arrow" size={14} />}</span>
            </>
          );
          const look = `flex h-full flex-col justify-between rounded-xl border p-5 ${lead ? "border-transparent bg-brand" : "border-line bg-white"}`;
          return (
            <li key={label} className="grid">
              {href ? <Link href={href} className={`${look} transition-shadow hover:shadow-[0_8px_24px_-12px_rgb(16_24_40/0.25)] ${lead ? "hover:bg-brand-dark" : "hover:border-brand/40"}`}>{inside}</Link> : <div className={look}>{inside}</div>}
            </li>
          );
        })}
      </ul>
      {children}
    </section>
  );
}

export default function RoleHome({ overview, name, role }: { overview: Overview; name: string; role: string }) {
  const { teaching, approving, safeguarding, administration, reporting } = overview;
  return (
    <div className="page grid gap-12 !pt-10">
      <header className="grid gap-6">
        <div>
          <p className="kicker">{role} workspace</p>
          <h1 className="mt-2 text-[1.7rem] leading-tight sm:text-[2rem]">Hello, {name}. Here is what needs you today.</h1>
          <p className="mt-2 max-w-3xl text-[0.9rem] leading-relaxed">{ROLE_NOTES[role] ?? "Your tools are in the menu on the left."}</p>
        </div>
        <div className="relative flex flex-wrap items-center gap-4 overflow-hidden rounded-xl border border-brand/15 bg-blush py-4 pl-9 pr-4">
          <span aria-hidden="true" className="ribbon absolute inset-y-0 left-0 w-4" />
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand shadow-sm"><Icon name="shield" /></span>
          <p className="min-w-[14rem] flex-1 text-[0.9rem] text-plum">Signed in as <b className="font-semibold">{role}</b>. Worried about a learner? Report it straight away.</p>
          <Link href="/concern" className="btn-quiet !min-h-8 !px-3.5 !text-[0.8rem]">Report a concern</Link>
        </div>
      </header>
      {overview.locked && (
        <section className="card grid max-w-2xl gap-3">
          <h2 className="text-lg font-semibold">Your {role} tools are locked</h2>
          <p>Staff accounts must set up two-step sign-in before their tools appear. It takes about a minute with an authenticator app.</p>
          <Link href="/security" className="btn justify-self-start">Set up two-step sign-in →</Link>
        </section>
      )}
      {teaching && (
        <Section title="My teaching" icon="pencil" action={["Open my courses", "/manage"]} tiles={[
          ["Assignments to review", teaching.toReview, "/manage/submissions"], ["My courses", teaching.courses, "/manage"], ["Learners", teaching.learners], ["Lessons not yet released", teaching.unreleased],
        ]}>
          <BarChart title="What is waiting on you" bars={[{ label: "Assignments to review", value: teaching.toReview }, { label: "Lessons not yet released", value: teaching.unreleased }]} />
        </Section>
      )}
      {approving && (
        <Section title="Waiting for approval" icon="check" action={["Review and release", "/manage"]} tiles={[["Unreleased lessons", approving.lessons, "/manage"], ["Hidden courses", approving.hidden]]}>
          <BarChart title="Unreleased lessons in each course" empty="Every lesson has been released." bars={approving.courses.map((c) => ({ label: c.title, value: c.waiting }))} />
          {approving.courses.length > 0 && (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {approving.courses.map((c) => <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3"><Link href={`/manage/courses/${c.id}`} className="font-medium text-plum hover:text-brand-dark">{c.title}</Link><span className="chip">{c.waiting} unreleased</span></li>)}
            </ul>
          )}
        </Section>
      )}
      {safeguarding && (
        <Section title="Child protection" icon="inbox" action={["Open concerns", "/child-protection"]} tiles={[
          ["Open concerns", safeguarding.open, "/child-protection"], ["Not yet assessed", safeguarding.unassessed], ["Urgent", safeguarding.urgent], ["Assigned to me", safeguarding.mine],
        ]}>
          <BarChart title="Open concerns" bars={[{ label: "Not yet assessed", value: safeguarding.unassessed, of: safeguarding.open }, { label: "Urgent", value: safeguarding.urgent, of: safeguarding.open }, { label: "Assigned to me", value: safeguarding.mine, of: safeguarding.open }]} />
        </Section>
      )}
      {reporting && (
        <Section title="Programme to date" icon="chart" action={["Open reports", "/reports"]} tiles={[
          ["Registered learners", reporting.registered, "/reports"], ["Enrolled learners", reporting.enrolled], ["Completed a course", reporting.completed], ["Certified", reporting.certified],
        ]}>
          <Funnel title="From sign-up to certificate" steps={[{ label: "Registered", value: reporting.registered }, { label: "Enrolled", value: reporting.enrolled }, { label: "Completed a course", value: reporting.completed }, { label: "Certified", value: reporting.certified }]} />
        </Section>
      )}
      {administration && (
        <Section title="Platform" icon="people" action={["Manage accounts", "/admin/users"]} tiles={[
          ["Accounts", administration.accounts, "/admin/users"], ["Staff accounts", administration.staff, "/admin/users?show=staff"], ["Awaiting guardian consent", administration.awaitingConsent, "/admin/users?show=consent"], ["Certificates", administration.certificates],
          ["Courses", administration.courses, "/manage"], ["Visible to learners", administration.visible], ["Assignments waiting", administration.toReview, "/manage/submissions"],
        ]}>
          <div className="grid gap-4 md:grid-cols-2">
            <BarChart title="Accounts" bars={[{ label: "Learners", value: administration.accounts - administration.staff, of: administration.accounts }, { label: "Staff", value: administration.staff, of: administration.accounts }, { label: "Awaiting guardian consent", value: administration.awaitingConsent, of: administration.accounts }]} />
            <BarChart title="Courses" bars={[{ label: "Visible to learners", value: administration.visible, of: administration.courses }, { label: "Hidden or in draft", value: administration.courses - administration.visible, of: administration.courses }]} />
          </div>
        </Section>
      )}
    </div>
  );
}
