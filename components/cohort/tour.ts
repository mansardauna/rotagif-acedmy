import type { TourStep } from "@/components/lms/Tour";

// The narrated onboarding video for the cohort portal, shipped with the site (made from the real screens).
export const COHORT_VIDEO = { src: "/cohort/onboarding.mp4", poster: "/cohort/onboarding-poster.jpg", title: "How ROTAGI Cohorts works" };

// The tour remembers it has run per person and role. The overview waits for it before opening "Get ready".
export const tourWho = (user: { username?: string; email?: string; firstName: string }, role: string) => `cohort:${user.username || user.email || user.firstName}:${role}`;
export const TOUR_DONE = "cohort-tour-done";

// Steps point at elements marked data-tour="…"; a step whose element is not on screen is skipped
// (on a phone the sidebar is closed, so the "menu" step speaks for it).
export function learnerSteps(name: string): TourStep[] {
  return [
    { title: `Welcome, ${name}`, body: "This is where your cohort happens: live sessions, attendance, tasks, your project and your certificate. Here is a short video, then a quick look around.", video: COHORT_VIDEO },
    { target: "menu", title: "Everything is in the menu", body: "Tap here for every page of your cohort: overview, sessions, attendance, tasks, your project, the map, help and your certificate. Your account and sign-out are at the bottom of the menu." },
    { target: "nav-overview", title: "Your overview", body: "Your next step, your next live session, announcements and how you are doing, all on one page." },
    { target: "nav-sessions", title: "Sessions", body: "Join links, dates in your own time, a calendar file to add every session, and recordings when you miss one." },
    { target: "nav-attendance", title: "Attendance", body: "Your facilitator confirms who attended. If you were marked absent, you can explain why here." },
    { target: "nav-progress", title: "Progress and tasks", body: "Hand in your tasks, read feedback and see exactly what you still need for your certificate." },
    { target: "nav-project", title: "My project", body: "Plan your project with checkpoints, keep links to your work, and when it is approved, choose to show it on the public showcase." },
    { target: "nav-help", title: "Help", body: "Search answers to common questions, or ask the programme team. Worried about safety? Report a concern from the menu." },
    { target: "search", title: "Find any page", body: "Search every page from here. On a keyboard, press Ctrl K." },
    { target: "account", title: "Your account", body: "Switch cohort, choose your email reminders, take this tour again, or sign out." },
  ];
}

export function staffSteps(name: string, roleName: string): TourStep[] {
  return [
    { title: `Welcome, ${name}`, body: `You are signed in as ${roleName}. The menu shows only the tools your role uses. Here is a short video, then a quick look around.`, video: COHORT_VIDEO },
    { target: "menu", title: "Your tools are in the menu", body: "Tap here for every tool your role can use. Your account, sign-in security and sign-out are at the bottom of the menu." },
    { target: "nav-today", title: "Today", body: "What needs you now: new applications, attendance to confirm, hand-ins to review, help requests and certificates." },
    { target: "nav-cohorts", title: "Cohorts", body: "Each cohort's applications, sessions and registers, learners, tasks, projects, resources and certificates. Copy a cohort to start the next one." },
    { target: "nav-help-desk", title: "Help desk", body: "Questions from learners. Answers are emailed and shown on their Help page." },
    { target: "nav-help-articles", title: "Help articles", body: "Write the answers learners can search, for every cohort or one." },
    { target: "nav-payments", title: "Payments", body: "Acceptance fees, waivers, refunds and the reconciliation export." },
    { target: "nav-reports", title: "Reports", body: "Applicants, enrolments, attendance and completions, with the counting rules beside each figure." },
    { target: "nav-concerns", title: "Concerns", body: "Safeguarding reports come only to you. Triage, record actions and escalate here." },
    { target: "nav-legacy", title: "Earlier cohort portals", body: "The old shared-PIN portals, kept so past learners can still get their attendance and certificates." },
    { target: "account", title: "Your account", body: "Sign-in security, email reminders, take this tour again, or sign out." },
  ];
}
