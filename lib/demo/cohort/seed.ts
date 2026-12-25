// The cohort portal's starting demo data. It mirrors the real portal's seed.js and dev.js extras
// (rotagi-cohort-portal/server/src), made fuller and consistent so every role has something to do.
// Every date is relative to the moment the demo first loads, so it never goes stale (store.ts also moves
// the dates along when a tester comes back days later).
import type {
  Announcement, Application, Attendance, AuditEntry, Certificate, Cohort, CommunityPost, Concern, Consent, Db, Enrolment,
  HelpArticle, OneTimeToken, Payment, Project, Resource, Review, SessionPlan, Submission, Task, Ticket, User,
} from "./types";
import { POLICY_VERSION, at, bornYearsAgo, days, nameKey } from "./util";

// Fixed ids, so links stay the same between resets: a two-letter kind and a number, as 24 hex characters.
const oid = (kind: string, n: number) => `${kind}${n.toString(16).padStart(22, "0")}`;
export const IDS = {
  running: oid("c0", 1), // Product Design, Cohort 1 (running now)
  open: oid("c0", 2), // Vibe Coding, Cohort 1 (open for applications)
  pilot: oid("c0", 3), // Product Design, Pilot cohort (finished)
  learner: oid("a1", 20),
};

const FEE = 500000; // NGN 5,000.00, in kobo
const FEES = (amount: number) => Math.round(amount * 0.015);

const HELP: [string, string, string][] = [
  ["Getting started", "Where do I start?", "Open your cohort from My Training. The overview shows your next session, the one thing to do next and a short \"get ready\" checklist. Work through the checklist in your first week."],
  ["Getting started", "How do I add the sessions to my calendar?", "On the Sessions page, download the calendar file and open it with your calendar app. Times show in your own time zone. If a session moves, you get an email and the Sessions page shows what changed."],
  ["Sessions and attendance", "How do I join a live session?", "Open the Sessions page. The join link for each session is shown there. If a session is cancelled, its link is removed and you are told by email."],
  ["Sessions and attendance", "I checked in. Why does my attendance still say \"pending\"?", "Checking in (open from 15 minutes before a session until it ends) only tells your facilitator you were there. Your attendance counts once the facilitator confirms it. Sessions waiting for confirmation are not counted in your rate yet."],
  ["Sessions and attendance", "I missed a session. What should I do?", "On the Attendance page, you can explain an absence or a late mark for that session. Staff read it and decide; you can see their decision and any change to your record."],
  ["Tasks and your project", "How do I hand in a task?", "Open the task, write your answer or add a link (starting https://), and hand it in. A facilitator reviews it. If it is sent back, read the feedback, update your work and hand it in again."],
  ["Tasks and your project", "Who can see my project?", "Your project workspace is private to you and the staff who support your cohort. A public showcase page is optional: it needs your agreement, a parent or guardian's permission if you are under 18, and staff approval before anything is published."],
  ["Fees and payments", "How do I pay the acceptance fee?", "Use the private application link in your first email from us. Payment is made on the payment provider's own secure page; card details never come to this portal. The provider adds its processing fee at checkout. Pay before the deadline in your offer, or the offer lapses."],
  ["Fees and payments", "What if I cannot afford the fee?", "Where waivers are offered, you can ask for one from your application link before the deadline. Staff decide, and you are told by email. While your request is being decided, your offer stays open."],
  ["Certificates", "How do I get my certificate?", "Your certificate needs every requirement met: enough confirmed attendance, the required tasks accepted and, where the cohort asks for one, your project approved. A programme manager then checks and approves it. The Certificate page shows what is still missing."],
  ["Getting help", "How do I ask for help?", "Use the Help page to send a help request. Staff reply there and you get an email when they do. Ask early: it is always fine to ask."],
  ["Getting help", "I am worried about my safety or someone else's. Who do I tell?", "Report a concern from the Help page. It goes only to the safeguarding team, who will follow it up. If someone is in immediate danger, contact the emergency services first."],
];

type Person = [first: string, last: string, city: string, state: string, share: boolean, age: number];

// Learners in the running cohort (after the demo learner). Tobi is 16: his posts wait for approval and the map never counts him.
const RUNNING: Person[] = [
  ["Tobi", "Adewale", "Ilorin", "Kwara", true, 16], ["Chioma", "Obi", "Lagos", "Lagos", true, 23], ["Musa", "Danjuma", "Abuja", "FCT", true, 27],
  ["Yetunde", "Ajayi", "Ibadan", "Oyo", true, 21], ["Ifeanyi", "Okeke", "Enugu", "Enugu", true, 25], ["Zainab", "Garba", "Kano", "Kano", true, 22],
  ["Samuel", "Etim", "Port Harcourt", "Rivers", true, 29], ["Halima", "Yusuf", "Ilorin", "Kwara", true, 20], ["David", "Ojo", "Lagos", "Lagos", true, 24],
  ["Blessing", "Akpan", "Abuja", "FCT", false, 26], ["Kunle", "Bakare", "Offa", "Kwara", true, 19],
];
// Learners from the finished pilot cohort: eight completed with a certificate, one did not finish, one withdrew.
const PILOT: Person[] = [
  ["Grace", "Nnamdi", "Lagos", "Lagos", true, 24], ["Abdul", "Salami", "Ilorin", "Kwara", true, 22], ["Ese", "Omoregie", "Port Harcourt", "Rivers", true, 26],
  ["Rukayat", "Lawal", "Ibadan", "Oyo", true, 23], ["Femi", "Oyelaran", "Abuja", "FCT", true, 28], ["Adaeze", "Uche", "Enugu", "Enugu", false, 21],
  ["Sani", "Abdullahi", "Kano", "Kano", true, 25], ["Bisi", "Adeniyi", "Lagos", "Lagos", true, 30], ["Peter", "Okon", "Calabar", "Cross River", true, 22],
  ["Joy", "Eke", "Benin City", "Edo", false, 20],
];
const CERT_CODES = ["7F3A9C2E5B1D", "B2C4D6E8F0A1", "3E5A7C9B1D2F", "C8D0E2F4A6B3", "5A1B3C7D9E0F", "E4F6A8B0C2D9", "9D7B5F3A1C8E", "1A2B3C4D5E6F"];

export function seed(): Db {
  const now = new Date().toISOString();
  const users: User[] = [];
  const person = (n: number, first: string, last: string, extra: Partial<User>): User => {
    const u: User = {
      id: oid("a1", n), firstName: first, lastName: last, birthDate: bornYearsAgo(30), roles: ["learner"], status: "active",
      mfaEnabled: false, preferences: { reminders: true }, location: { city: "", state: "", country: "Nigeria", share: false }, createdAt: days(-200), ...extra,
    };
    users.push(u);
    return u;
  };
  const staff = (n: number, username: string, first: string, last: string, roles: string[], extra: Partial<User> = {}) =>
    person(n, first, last, { username, email: `${first}.${last}@rotagi.example`.toLowerCase(), roles, birthDate: bornYearsAgo(38 + n), createdAt: days(-300), ...extra });

  const admin = staff(1, "testadmin", "Tunde", "Adebayo", ["admin"]);
  const manager = staff(2, "testmanager", "Folake", "Adeyemi", ["manager"], { mfaEnabled: true });
  const ngozi = staff(3, "testfacilitator", "Ngozi", "Okafor", ["facilitator"]);
  const emeka = staff(4, "emeka.nwosu", "Emeka", "Nwosu", ["facilitator"]);
  const editor = staff(5, "testeditor", "Kemi", "Balogun", ["editor"]);
  staff(6, "testviewer", "Ibrahim", "Sule", ["viewer"]);
  const safeguard = staff(7, "testsafeguard", "Hadiza", "Lawal", ["safeguarding"], { mfaEnabled: true });
  const finance = staff(8, "testfinance", "Chinedu", "Eze", ["finance"]);

  const learner = (n: number, [first, last, city, state, share, age]: Person, extra: Partial<User> = {}) =>
    person(n, first, last, {
      username: `${first}.${last}`.toLowerCase(), ...(age >= 18 && { email: `${first}.${last}@example.test`.toLowerCase() }),
      birthDate: bornYearsAgo(age, 40 + n * 7), location: { city, state, country: "Nigeria", share }, createdAt: days(-20), ...extra,
    });
  const amina = learner(20, ["Amina", "Bello", "Ilorin", "Kwara", true, 24], { username: "testlearner", email: "amina.bello@example.test" });
  const running = [amina, ...RUNNING.map((p, i) => learner(21 + i, p))];
  const pilotPeople = PILOT.map((p, i) => learner(40 + i, p, { createdAt: days(-160) }));
  const [tobi, chioma, musa, yetunde, ifeanyi, zainab, samuel, halima, david, blessing, kunle] = running.slice(1);

  // ---------- Cohorts ----------
  const rules = { minAttendancePercent: 75, lateCountsAsPresent: true, projectRequired: true, weights: { attendance: 40, tasks: 30, project: 30 } };
  const cohorts: Cohort[] = [
    {
      id: IDS.running, slug: "product-design-cohort-1", programme: "Product Design (UI/UX)", name: "Product Design (UI/UX), Cohort 1",
      summary: "Six weeks of hands-on product design: understand real users in your community, sketch ideas, build a clickable prototype and present it on demo day.",
      outline: "Week 1: understanding users and their problems.\nWeek 2: sketching and choosing ideas.\nWeek 3: prototyping in Figma.\nWeek 4: testing with real people.\nWeek 5: improving your design.\nWeek 6: presenting your project on demo day.",
      expectations: "Join the live sessions (at least 75% of them), hand in the weekly tasks, and build a small project of your own. Be kind in the community and ask for help early: your facilitators would rather hear from you sooner than later.",
      startsOn: at(-12, 0), endsOn: at(30, 0), timezone: "Africa/Lagos", capacity: 30, minAge: 16, maxAge: null,
      applicationsOpenAt: at(-60, 8), applicationsCloseAt: at(-25, 22),
      questions: [{ key: "why", label: "Why do you want to join this programme?", required: true, long: true }, { key: "laptop", label: "Do you have a laptop you can use for sessions?", required: true, long: false }],
      facilitatorIds: [ngozi.id, emeka.id], rules, fee: { amount: FEE, currency: "NGN", daysToPay: 7, waiversOffered: true, terms: "The acceptance fee confirms your place and covers your learning materials. Ask for a waiver if the fee is a barrier: it will not affect our decision." },
      communityEnabled: true, status: "running", createdAt: days(-70), updatedAt: days(-12),
    },
    {
      id: IDS.open, slug: "vibe-coding-cohort-1", programme: "Vibe Coding", name: "Vibe Coding, Cohort 1",
      summary: "Build your first web app with the help of AI coding tools. No coding experience needed: just curiosity, a laptop or phone, and a few hours a week.",
      outline: "Week 1: how the web works.\nWeek 2: talking to AI coding tools.\nWeek 3: your first page.\nWeek 4: adding data.\nWeek 5: sharing your app.\nWeek 6: demo day.",
      expectations: "Two live sessions a week, a short task each week and a small app of your own by the end.",
      startsOn: at(30, 0), endsOn: at(72, 0), timezone: "Africa/Lagos", capacity: 20, minAge: 13, maxAge: null,
      applicationsOpenAt: at(-10, 8), applicationsCloseAt: at(18, 22),
      questions: [
        { key: "why", label: "Why do you want to join this programme?", required: true, long: true },
        { key: "laptop", label: "Do you have a laptop or phone you can use for sessions?", required: true, long: false },
        { key: "time", label: "How will you make time for your training?", required: false, long: true },
        { key: "experience", label: "Have you built anything with code before? (It is fine if not.)", required: false, long: true },
        { key: "support", label: "Accessibility or learning support needs (optional)", required: false, long: true },
      ],
      facilitatorIds: [emeka.id], rules, fee: { amount: FEE, currency: "NGN", daysToPay: 7, waiversOffered: true, terms: "The acceptance fee confirms your place. Ask for a waiver if the fee is a barrier." },
      communityEnabled: false, status: "open", createdAt: days(-15), updatedAt: days(-10),
    },
    {
      id: IDS.pilot, slug: "product-design-pilot", programme: "Product Design (UI/UX)", name: "Product Design (UI/UX), Pilot cohort",
      summary: "The first run of the Product Design programme, with ten learners from across Nigeria.",
      outline: "Five weeks: users, ideas, prototypes, testing and a final presentation.", expectations: "Join the sessions, hand in the tasks and finish a project.",
      startsOn: at(-150, 0), endsOn: at(-115, 0), timezone: "Africa/Lagos", capacity: 12, minAge: 16, maxAge: null,
      applicationsOpenAt: at(-200, 8), applicationsCloseAt: at(-165, 22), questions: [{ key: "why", label: "Why do you want to join this programme?", required: true, long: true }],
      facilitatorIds: [ngozi.id], rules, fee: { amount: 0, currency: "NGN", daysToPay: 7, waiversOffered: true, terms: "" },
      communityEnabled: false, status: "closed", createdAt: days(-210), updatedAt: days(-110),
    },
  ];

  // ---------- Applications, consents, payments, enrolments ----------
  const applications: Application[] = [];
  const payments: Payment[] = [];
  const consents: Consent[] = [];
  const enrolments: Enrolment[] = [];
  const tokens: OneTimeToken[] = [];
  type Who = { firstName: string; lastName: string; email?: string; birthDate: string };
  let appN = 0;
  let payN = 0;
  // Application references look like the real ones (RTG-VIBE-K7M2P) and never repeat.
  const ref = (prefix: string) => {
    let x = (appN * 2654435761) >>> 0;
    return `RTG-${prefix}-${Array.from({ length: 5 }, () => { const c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[x & 31]; x >>>= 5; return c; }).join("")}`;
  };
  function application(cohort: Cohort, who: Who, status: string, when: number, extra: Partial<Application> = {}): Application {
    appN += 1;
    const a: Application = {
      id: oid("a9", appN), cohortId: cohort.id, reference: ref(cohort.slug.replace(/[^a-z0-9]/g, "").slice(0, 4).toUpperCase()), token: `app-${oid("a9", appN)}`,
      firstName: who.firstName, lastName: who.lastName, email: who.email, birthDate: who.birthDate, phone: "+234 803 000 " + String(1000 + appN).slice(-4),
      answers: { why: "I want to learn how to design products that solve problems people around me face every day.", laptop: "Yes", experience: "" },
      nameKey: nameKey(who.firstName, who.lastName), status, history: [{ type: "submitted", at: days(when) }], createdAt: days(when), updatedAt: days(when), ...extra,
    };
    applications.push(a);
    return a;
  }
  const offer = (a: Application, cohort: Cohort, when: number, by = manager.id) => {
    a.offer = { amount: cohort.fee.amount, currency: cohort.fee.currency, dueAt: cohort.fee.amount > 0 ? days(when + cohort.fee.daysToPay) : null, terms: cohort.fee.terms, offeredAt: days(when) };
    a.history.push({ type: "offered", by, at: days(when) });
  };
  function payment(a: Application, status: string, when: number, extra: Partial<Payment> = {}): Payment {
    payN += 1;
    const p: Payment = {
      id: oid("9a", payN), applicationId: a.id, cohortId: a.cohortId, provider: "simulated", reference: `${a.reference}-P${(0x1a2b3c00 + payN * 7919).toString(16).toUpperCase()}`,
      amount: a.offer?.amount ?? FEE, currency: "NGN", status, createdAt: days(when), events: [{ source: "checkout", status: "pending", at: days(when) }],
      ...(status === "paid" && { paidAt: days(when + 0.01), fees: FEES(a.offer?.amount ?? FEE), channel: "card" }), ...extra,
    };
    if (status === "paid") p.events.push({ source: "verify", status: "paid", at: days(when + 0.01) });
    payments.push(p);
    return p;
  }
  const accept = (a: Application, when: number) => a.history.push({ type: "accepted", note: "Place confirmed", at: days(when) });
  function enrol(a: Application, u: User, cohort: Cohort, when: number, status: Enrolment["status"] = "active") {
    a.status = "enrolled";
    a.userId = u.id;
    a.history.push({ type: "activated", at: days(when) });
    enrolments.push({ id: oid("e0", enrolments.length + 1), userId: u.id, cohortId: cohort.id, applicationId: a.id, status, onboarding: { expectationsReadAt: days(when + 1), calendarAddedAt: days(when + 1), helpSeenAt: days(when + 2) }, createdAt: days(when) });
  }
  const [runningC, openC, pilotC] = cohorts;

  // Running cohort: everyone applied, was offered a place, paid (or had the fee waived) and set up an account.
  running.forEach((u, i) => {
    const a = application(runningC, { firstName: u.firstName, lastName: u.lastName, email: u.email, birthDate: u.birthDate! }, "submitted", -45 + i);
    if (u === tobi) a.guardian = { name: "Mrs Funmilayo Adewale", relationship: "Mother", email: "funmilayo.adewale@example.test" };
    if (i % 3 === 0) a.history.push({ type: "shortlisted", by: manager.id, at: days(-38 + i * 0.2) });
    offer(a, runningC, -33 + i * 0.3);
    if (u === kunle) {
      a.waiver = { requestedAt: days(-31), reason: "My family cannot afford the fee this month; I help my mother at her shop after school.", decidedAt: days(-30), decidedBy: manager.id, approved: true, note: "Waiver approved: clear need." };
      a.history.push({ type: "waiver_requested", note: a.waiver.reason, at: days(-31) }, { type: "waiver_approved", note: "Waiver approved: clear need.", by: manager.id, at: days(-30) });
    } else {
      const p = payment(a, "paid", -31 + i * 0.3);
      a.history.push({ type: "paid", note: `NGN 5,000.00 (${p.reference})`, at: p.paidAt! });
      if (u === david) { p.status = "disputed"; p.events.push({ source: "webhook", status: "disputed", at: days(-5) }); }
      if (u === samuel) payment(a, "paid", -30.9 + i * 0.3, { events: [{ source: "checkout", status: "pending", at: days(-30.9 + i * 0.3) }, { source: "verify", status: "paid", note: "Second payment for the same offer: refund needed", at: days(-30.8 + i * 0.3) }] });
    }
    if (u === tobi) {
      consents.push({ id: oid("cc", 1), applicationId: a.id, childId: u.id, scope: "participation", policyVersion: POLICY_VERSION, giverName: a.guardian!.name, relationship: "Mother", giverContact: a.guardian!.email, method: "guardian_link", grantedAt: days(-40), withdrawToken: "demo-withdraw" });
      a.history.push({ type: "consent_given", at: days(-40) });
    }
    accept(a, -29 + i * 0.3);
    enrol(a, u, runningC, -28 + i * 0.3);
  });
  // The demo learner's "get ready" list: 4 of 5 done. The calendar step is left for the tester.
  const aminaEnrolment = enrolments.find((e) => e.userId === amina.id)!;
  aminaEnrolment.onboarding = { expectationsReadAt: days(-11), helpSeenAt: days(-10) };
  const tobiEnrolment = enrolments.find((e) => e.userId === tobi.id)!;
  tobiEnrolment.onboarding = { expectationsReadAt: days(-11) };
  // Some who did not get in.
  const declined = application(runningC, { firstName: "Bayo", lastName: "Afolabi", email: "bayo.afolabi@example.test", birthDate: bornYearsAgo(31) }, "declined", -44);
  declined.history.push({ type: "declined", note: "This cohort is for people starting out; your experience is well beyond it. Please look at our advanced programmes.", by: manager.id, at: days(-36) });
  const lapsed = application(runningC, { firstName: "Uchenna", lastName: "Eze", email: "uchenna.eze@example.test", birthDate: bornYearsAgo(22) }, "expired", -43);
  offer(lapsed, runningC, -33);
  payment(lapsed, "failed", -30, { events: [{ source: "checkout", status: "pending", at: days(-30) }, { source: "verify", status: "failed", at: days(-30) }] });
  lapsed.history.push({ type: "expired", note: "The acceptance deadline passed", at: days(-26) });

  // Pilot cohort: no fee. Eight completed, Peter did not finish, Joy withdrew.
  pilotPeople.forEach((u, i) => {
    const a = application(pilotC, { firstName: u.firstName, lastName: u.lastName, email: u.email, birthDate: u.birthDate! }, "submitted", -180 + i);
    offer(a, pilotC, -170 + i * 0.2);
    accept(a, -170 + i * 0.2);
    enrol(a, u, pilotC, -165 + i * 0.2, i < 8 ? "completed" : i === 8 ? "active" : "withdrawn");
    if (i < 8) enrolments.at(-1)!.completedAt = days(-112);
  });

  // Vibe Coding: applications in every state, for the programme manager.
  const adult = (first: string, last: string, age: number): Who => ({ firstName: first, lastName: last, email: `${first}.${last}@example.test`.toLowerCase(), birthDate: bornYearsAgo(age, 100) });
  const vibe = (who: Who, status: string, when: number, extra: Partial<Application> = {}) =>
    application(openC, who, status, when, { answers: { why: "I keep having ideas for apps for my church and my friends' businesses, and I want to finally build one.", laptop: "Yes, a laptop", experience: "" }, ...extra });
  vibe(adult("Ada", "Okonkwo", 22), "submitted", -2, { token: "demo-new" });
  const emmanuel = vibe(adult("Emmanuel", "Obi", 19), "submitted", -6);
  vibe({ ...adult("Emmanuel", "Obi", 19), email: "emma.obi2006@example.test", birthDate: emmanuel.birthDate }, "submitted", -1, { duplicateOf: emmanuel.id, answers: { why: "Applying again because I typed my email wrong last time.", laptop: "Phone only", experience: "" } });
  for (const [first, last, age, when] of [["Fatima", "Bello", 24, -8], ["Uche", "Nwankwo", 20, -7]] as const) {
    const a = vibe(adult(first, last, age), "shortlisted", when);
    a.history.push({ type: "shortlisted", by: manager.id, at: days(when + 2) });
  }
  const kelechi = vibe(adult("Kelechi", "Ibe", 27), "info_requested", -9);
  kelechi.history.push({ type: "info_requested", note: "Please tell us which days of the week you can join the live sessions.", by: manager.id, at: days(-5) });
  // Offered: her first card payment was declined, so she can try again from her application link.
  const rashidat = vibe(adult("Rashidat", "Ogunleye", 23), "offered", -9, { token: "demo-offer" });
  offer(rashidat, openC, -4);
  payment(rashidat, "failed", -3, { events: [{ source: "checkout", status: "pending", at: days(-3) }, { source: "verify", status: "failed", at: days(-3) }] });
  // Offered, with a checkout still open: the simulated provider reports it paid when finance clicks "Ask provider".
  const chika = vibe(adult("Chika", "Nwafor", 26), "offered", -8);
  offer(chika, openC, -3);
  payment(chika, "pending", -0.2, { outcome: "success" });
  // Offered, asked for a fee waiver: waiting for the manager.
  const olumide = vibe(adult("Olumide", "Fashola", 21), "offered", -8, { token: "demo-waiver" });
  offer(olumide, openC, -4);
  olumide.waiver = { requestedAt: days(-2), reason: "I lost my job last month and I am using this time to learn new skills. I cannot pay the fee right now." };
  olumide.history.push({ type: "waiver_requested", note: olumide.waiver.reason, at: days(-2) });
  // Under 18: fee paid by her guardian, waiting for the guardian's consent.
  const precious = vibe({ firstName: "Precious", lastName: "Udo", birthDate: bornYearsAgo(15, 120) }, "offered", -7, {
    token: "demo-child", guardian: { name: "Mr Emmanuel Udo", relationship: "Father", email: "emmanuel.udo@example.test" },
  });
  tokens.push({ token: "demo-guardian", purpose: "guardian_consent", applicationId: precious.id, expiresAt: days(10) });
  offer(precious, openC, -3);
  const pp = payment(precious, "paid", -2);
  precious.history.push({ type: "paid", note: `NGN 5,000.00 (${pp.reference})`, at: pp.paidAt! });
  // Confirmed places, not yet set up as accounts.
  const ahmed = vibe(adult("Ahmed", "Musa", 25), "accepted", -10, { token: "demo-accepted" });
  offer(ahmed, openC, -6);
  const ap = payment(ahmed, "paid", -5);
  ahmed.history.push({ type: "paid", note: `NGN 5,000.00 (${ap.reference})`, at: ap.paidAt! });
  accept(ahmed, -5);
  tokens.push({ token: "demo-activate", purpose: "activation", applicationId: ahmed.id, expiresAt: days(9) });
  const mariam = vibe(adult("Mariam", "Sadiq", 18), "accepted", -10);
  offer(mariam, openC, -6);
  mariam.waiver = { requestedAt: days(-5.5), reason: "I am a student and my parents are not working at the moment.", decidedAt: days(-4), decidedBy: manager.id, approved: true, note: "Approved: student, no income." };
  mariam.history.push({ type: "waiver_requested", note: mariam.waiver.reason, at: days(-5.5) }, { type: "waiver_approved", note: "Approved: student, no income.", by: manager.id, at: days(-4) });
  accept(mariam, -4);
  tokens.push({ token: `${mariam.reference.toLowerCase()}-activate`, purpose: "activation", applicationId: mariam.id, expiresAt: days(10) });
  const john = vibe(adult("John", "Bassey", 30), "waitlisted", -9);
  john.history.push({ type: "waitlisted", note: "We had many strong applications; you are high on the waiting list.", by: manager.id, at: days(-4) });
  const funmi = vibe(adult("Funmi", "Alade", 35), "declined", -9);
  funmi.history.push({ type: "declined", note: "Thank you for applying. This cohort is full of beginners and you already build apps professionally.", by: manager.id, at: days(-5) });
  for (const a of applications) a.updatedAt = a.history.at(-1)!.at;

  // ---------- Sessions and attendance ----------
  const sessions: SessionPlan[] = [];
  const session = (cohort: Cohort, title: string, startsAt: string, endsAt: string, extra: Partial<SessionPlan> = {}) => {
    const s: SessionPlan = {
      id: oid("5e", sessions.length + 1), cohortId: cohort.id, title, description: "", startsAt, endsAt, joinUrl: `https://meet.google.com/rtg-${(sessions.length + 101).toString(36)}-demo`,
      location: "", facilitatorIds: [ngozi.id], materials: [], recordingUrl: "", attendanceRequired: true, status: "scheduled", changes: [], createdAt: cohort.createdAt, updatedAt: cohort.createdAt, ...extra,
    };
    sessions.push(s);
    return s;
  };
  const hour = (n: number, h: number) => [at(n, h), at(n, h + 1, 30)] as const;
  const held = [
    session(runningC, "Welcome and introductions", ...hour(-11, 16), { description: "Meet your facilitators and each other, and find your way around the portal.", recordingUrl: "https://www.youtube.com/watch?v=rotagi-welcome" }),
    session(runningC, "Understanding your users", ...hour(-8, 16), { description: "How to talk to people about their problems without leading them.", recordingUrl: "https://www.youtube.com/watch?v=rotagi-users", materials: [{ label: "Interview question bank", url: "https://docs.google.com/document/d/rotagi-interview-questions" }] }),
    session(runningC, "Sketching ideas", ...hour(-4, 16), { description: "Crazy eights, storyboards and choosing an idea to build.", facilitatorIds: [emeka.id], recordingUrl: "https://www.youtube.com/watch?v=rotagi-sketching" }),
  ];
  // A drop-in happening as the demo loads, so a tester can check in.
  const t = new Date(Date.now() - 20 * 60 * 1000);
  t.setUTCMinutes(Math.floor(t.getUTCMinutes() / 5) * 5, 0, 0);
  const live = session(runningC, "Drop-in design clinic", t.toISOString(), new Date(t.getTime() + 2 * 3600 * 1000).toISOString(), { description: "Bring your sketches and questions. Check in when you join.", joinUrl: "https://meet.google.com/rtg-clinic-demo", facilitatorIds: [ngozi.id, emeka.id] });
  session(runningC, "Prototyping in Figma", ...hour(2, 16), { description: "Turn your sketch into a clickable prototype.", materials: [{ label: "Prototype checklist", url: "https://docs.google.com/document/d/rotagi-prototype-checklist" }, { label: "Figma starter file", url: "https://www.figma.com/community/file/rotagi-starter" }], changes: [{ note: "Moved from Tuesday to Thursday because of the public holiday. Same time.", by: manager.id, at: days(-3) }] });
  session(runningC, "Testing with real people", ...hour(6, 16), { description: "Run a five-minute usability test and learn from what you see.", facilitatorIds: [emeka.id] });
  session(runningC, "Guest talk: working as a designer", ...hour(9, 15), { status: "cancelled", joinUrl: "https://meet.google.com/rtg-guest-demo", attendanceRequired: false, changes: [{ note: "Cancelled: our guest is unwell. The recording of a similar talk is in Resources, and we will try to rebook.", by: manager.id, at: days(-1) }] });
  session(runningC, "Improving your design", ...hour(13, 16));
  session(runningC, "Demo day: presenting your project", ...hour(27, 14), { description: "Show your project to the cohort, family and friends.", location: "ROTAGI Hub, Ilorin (or join online)", facilitatorIds: [ngozi.id, emeka.id] });
  session(openC, "Welcome to Vibe Coding", ...hour(31, 16), { facilitatorIds: [emeka.id] });
  session(openC, "How the web works", ...hour(34, 16), { facilitatorIds: [emeka.id] });
  session(openC, "Your first page with an AI helper", ...hour(38, 16), { facilitatorIds: [emeka.id] });
  const pilotSessions = [-149, -144, -139, -134, -129, -120].map((d, i) => session(pilotC, ["Welcome", "Understanding users", "Sketching ideas", "Prototyping", "Testing", "Final presentations"][i], ...hour(d, 16), { recordingUrl: i % 2 ? "https://www.youtube.com/watch?v=rotagi-pilot" : "" }));

  const attendance: Attendance[] = [];
  const mark = (s: SessionPlan, u: User, status: string, extra: Partial<Attendance> = {}) => {
    const verified = status !== "pending";
    attendance.push({
      id: oid("ad", attendance.length + 1), sessionId: s.id, cohortId: s.cohortId, userId: u.id, status,
      ...(verified && { verifiedBy: s.facilitatorIds[0], verifiedAt: new Date(Date.parse(s.endsAt) + 3600 * 1000).toISOString() }),
      history: verified ? [{ from: "pending", to: status, reason: "", by: s.facilitatorIds[0], at: new Date(Date.parse(s.endsAt) + 3600 * 1000).toISOString() }] : [], ...extra,
    });
  };
  const PATTERN = ["present", "present", "late", "present", "absent", "present", "present", "excused", "present", "late", "present"];
  running.forEach((u, i) => {
    held.forEach((s, j) => {
      if (u === amina) {
        if (j === 1) mark(s, u, "absent", { appeal: { reason: "My area had no power that evening and my phone died before the session started. I watched the recording the next morning.", at: days(-7) } });
        else mark(s, u, "present", { checkedInAt: new Date(Date.parse(s.startsAt) + 2 * 60 * 1000).toISOString() });
        return;
      }
      if (u === david && j === 2) { mark(s, u, "pending", { checkedInAt: new Date(Date.parse(s.startsAt) + 5 * 60 * 1000).toISOString() }); return; }
      if (u === samuel && j === 0) { mark(s, u, "absent", { appeal: { reason: "I was at work and could not get away. I have watched the recording.", at: days(-9), outcome: "rejected", decidedBy: ngozi.id, decidedAt: days(-8), note: "Work is not a reason we can excuse, but thank you for catching up on the recording." } }); return; }
      mark(s, u, PATTERN[(i + j * 3) % PATTERN.length]);
    });
  });
  mark(live, chioma, "pending", { checkedInAt: new Date(Date.parse(live.startsAt) + 3 * 60 * 1000).toISOString() });
  mark(live, zainab, "pending", { checkedInAt: new Date(Date.parse(live.startsAt) + 6 * 60 * 1000).toISOString() });
  pilotPeople.forEach((u, i) => pilotSessions.forEach((s, j) => { if (i < 9) mark(s, u, i === 8 && j > 2 ? "absent" : (i + j) % 7 === 3 ? "late" : "present"); }));

  // ---------- Tasks and submissions ----------
  const tasks: Task[] = [];
  const task = (cohort: Cohort, title: string, instructions: string, dueAt: string | null, extra: Partial<Task> = {}) => {
    const x: Task = { id: oid("7a", tasks.length + 1), cohortId: cohort.id, title, instructions, dueAt, answerType: "text_or_link", required: true, published: true, maxScore: null, rubric: [], createdAt: cohort.createdAt, ...extra };
    tasks.push(x);
    return x;
  };
  const t1 = task(runningC, "Interview someone who might use your idea", "Talk to one person for about 10 minutes about a problem they have. Write down three things you learned, and one thing that surprised you.", at(-7, 22), { answerType: "text" });
  const t2 = task(runningC, "Map your user's journey", "Draw or write the steps your user goes through today to deal with their problem. Mark the moments that frustrate them. Share a photo or a link, or describe it in writing.", at(-1, 22), {
    maxScore: 20, rubric: [{ criterion: "Understands the user", points: 8 }, { criterion: "Clear steps and pain points", points: 6 }, { criterion: "Presentation", points: 6 }],
  });
  const t3 = task(runningC, "Share your first sketch", "Add a link to a photo or file of your first sketch (Google Drive, Figma or an image link).", at(4, 22), { answerType: "link" });
  task(runningC, "Build a clickable prototype", "Link to a Figma prototype that someone can click through to complete the main task.", at(11, 22), { answerType: "link", maxScore: 10 });
  task(runningC, "Final reflection", "What did you learn, what would you do differently, and what is next for your project?", at(29, 22), { answerType: "text", published: false });
  const pilotTasks = [task(pilotC, "User interview notes", "Interview one person.", at(-140, 22), { answerType: "text" }), task(pilotC, "Prototype link", "Share your prototype.", at(-128, 22), { answerType: "link" }), task(pilotC, "Optional extra: style guide", "Share a style guide.", at(-122, 22), { required: false })];

  const submissions: Submission[] = [];
  const answer = (x: Task, u: User, when: number, text = "", link = "") => ({ text: text || (x.answerType === "link" ? "" : `My answer for "${x.title}".`), link: link || (x.answerType === "text" ? "" : `https://docs.google.com/document/d/${u.firstName.toLowerCase()}-${x.id.slice(-4)}`), at: days(when) });
  const submit = (x: Task, u: User, when: number, reviews: Review[] = [], extra: Partial<Submission> = {}) => {
    const status = reviews.length ? reviews.at(-1)!.outcome : "submitted";
    submissions.push({ id: oid("5b", submissions.length + 1), taskId: x.id, cohortId: x.cohortId, userId: u.id, status, attempts: [answer(x, u, when)], reviews, updatedAt: reviews.at(-1)?.at ?? days(when), ...extra });
  };
  const ok = (when: number, feedback: string, by = ngozi.id, score?: number, rubricScores?: number[]): Review => ({ outcome: "accepted", feedback, by, at: days(when), ...(score != null && { score }), ...(rubricScores && { rubricScores }) });
  const back = (when: number, feedback: string, by = ngozi.id, score?: number, rubricScores?: number[]): Review => ({ outcome: "returned", feedback, by, at: days(when), ...(score != null && { score }), ...(rubricScores && { rubricScores }) });
  submissions.push({
    id: oid("5b", 1), taskId: t1.id, cohortId: t1.cohortId, userId: amina.id, status: "accepted",
    attempts: [{ text: "I spoke to my aunt, who sells foodstuff at Oja Oba market.\n1. She loses about an hour each morning waiting for buses that are already full.\n2. She checks with other traders on WhatsApp to guess when the bus is coming.\n3. She would pay a little to know the wait time.\nSurprise: she cares more about knowing than about the bus being faster.", link: "", at: days(-8) }],
    reviews: [ok(-6, "Lovely, detailed notes, Amina. The surprise is the most useful part: build on it in your journey map.")], updatedAt: days(-6),
  });
  submissions.push({ id: oid("5b", 2), taskId: t2.id, cohortId: t2.cohortId, userId: amina.id, status: "submitted", attempts: [{ text: "Here is my aunt's morning journey, from leaving home to arriving at the market. The red notes are where she gets frustrated.", link: "https://www.figma.com/file/amina-journey-map", at: days(-1.2) }], reviews: [], updatedAt: days(-1.2) });
  submit(t1, chioma, -7.5, [ok(-6, "Great interview.")]);
  submit(t2, chioma, -1.5, [ok(-0.6, "Clear and well presented.", ngozi.id, 17, [7, 5, 5])]);
  submit(t1, musa, -7, [back(-6, "Please add the three things you learned: at the moment there is only a summary.")]);
  submit(t2, musa, -1);
  submit(t1, yetunde, -7.2, [ok(-6, "Good work.", emeka.id)]);
  submit(t2, yetunde, -0.8);
  submit(t1, tobi, -6.5);
  submit(t1, ifeanyi, -7.1, [ok(-6, "Good.")]);
  submit(t2, ifeanyi, -1.1, [back(-0.4, "A good start. Show where your user gets frustrated, then hand it in again.", ngozi.id, 9, [4, 3, 2])]);
  submit(t1, zainab, -7.8, [ok(-6.5, "Excellent.", emeka.id)]);
  submit(t2, zainab, -2, [ok(-1, "Brilliant detail on the pain points.", emeka.id, 19, [8, 6, 5])]);
  submit(t3, zainab, -0.3);
  submit(t1, samuel, -5.5);
  submit(t1, halima, -7.4, [ok(-6, "Well done.")]);
  submit(t1, blessing, -7.3, [ok(-6.2, "Good.", emeka.id)]);
  submit(t2, blessing, -0.5);
  submissions.push({
    id: oid("5b", submissions.length + 1), taskId: t1.id, cohortId: t1.cohortId, userId: kunle.id, status: "submitted",
    attempts: [answer(t1, kunle, -7), { text: "Updated: I spoke to my uncle again and wrote down the three things I learned and what surprised me.", link: "", at: days(-2) }],
    reviews: [back(-5, "Who did you talk to, and what did you learn? Add the three things.")], updatedAt: days(-2),
  });
  pilotPeople.slice(0, 9).forEach((u, i) => pilotTasks.slice(0, 2).forEach((x, j) => { if (!(i === 8 && j === 1)) submit(x, u, -141 + j * 12, [ok(-139 + j * 12, "Well done.")]); }));

  // ---------- Projects ----------
  const projects: Project[] = [];
  const project = (u: User, cohort: Cohort, title: string, extra: Partial<Project> = {}) => {
    const p: Project = {
      id: oid("b0", projects.length + 1), userId: u.id, cohortId: cohort.id, title, problem: "", description: "", milestones: [], updates: [], evidence: [], review: "draft", feedback: [],
      showcase: { status: "none", history: [] }, version: 1, updatedAt: days(-3), ...extra,
    };
    projects.push(p);
    return p;
  };
  project(amina, runningC, "Ilorin bus stop finder", {
    problem: "Traders and students in Ilorin wait a long time at bus stops without knowing when the next bus is coming, or whether it will have space.",
    description: "A simple phone app where people at a bus stop share when a bus passes and how full it is, so others can see the likely wait before they leave home.",
    milestones: [
      { title: "Write down the problem and who has it", status: "done" }, { title: "Talk to two people who have the problem", status: "done" },
      { title: "Sketch your first idea", status: "doing" }, { title: "Build a first version", status: "todo" }, { title: "Test it with someone and improve it", status: "todo" }, { title: "Hand it in for review", status: "todo" },
    ],
    updates: [{ note: "Interviewed my aunt and a student at Unilorin. Both said not knowing the wait is the worst part.", links: [], at: days(-6) }, { note: "First sketches done: a map view and a simple list of stops.", links: ["https://www.figma.com/file/amina-sketches"], at: days(-2) }],
    evidence: [{ label: "Interview notes", url: "https://drive.google.com/file/d/1AminaInterviewNotes2025/view", driveFileId: "1AminaInterviewNotes2025", at: days(-6) }],
    feedback: [{ text: "Strong problem statement. Keep it small: one route first.", by: ngozi.id, at: days(-5) }], version: 4, updatedAt: days(-2),
  });
  project(chioma, runningC, "Market price checker", {
    problem: "Shoppers in Lagos markets cannot tell whether a price is fair, so they spend a long time haggling or overpay.",
    description: "A shared list of recent prices for common foodstuffs at each market, updated by shoppers, so people know a fair price before they go.",
    milestones: [{ title: "Interview shoppers", status: "done" }, { title: "Prototype", status: "done" }, { title: "Test with 3 people", status: "done" }],
    review: "submitted", finalSubmittedAt: days(-1), version: 6, updatedAt: days(-1),
  });
  project(zainab, runningC, "Tailor booking app", {
    problem: "Tailors in Kano lose track of orders and customers do not know when their clothes will be ready.", description: "A booking and reminder tool for small tailoring shops, with a text message when an order is ready.",
    review: "changes_requested", finalSubmittedAt: days(-4), feedback: [{ text: "Nice idea. Please add what you learned from testing it with a tailor before handing it in again.", by: emeka.id, at: days(-3) }], version: 5,
  });
  // An early finisher: project approved, and a public page waiting for a manager's approval.
  const showcaseCopy = { displayName: "Halima Y.", title: "Okada fare guide", problem: "New arrivals in Ilorin are often overcharged by okada riders because they do not know what a fair fare is.", solution: "A simple guide where riders and passengers agree typical fares between landmarks. Riders I tested it with liked it because it ends long arguments.", skills: ["User interviews", "Prototyping", "Usability testing"], imageUrls: [], demoUrl: "https://www.figma.com/proto/halima-okada-fares" };
  project(halima, runningC, "Okada fare guide", {
    problem: showcaseCopy.problem, description: showcaseCopy.solution, milestones: [{ title: "Interview riders and passengers", status: "done" }, { title: "Prototype", status: "done" }, { title: "Test with 5 people", status: "done" }],
    review: "approved", finalSubmittedAt: days(-5), feedback: [{ text: "Approved: a clear problem, tested properly. Well done, Halima.", by: ngozi.id, at: days(-4) }], version: 7, updatedAt: days(-1),
    showcase: { status: "in_review", draft: showcaseCopy, learnerConsentAt: days(-1), rightsAcceptedAt: days(-1), history: [{ type: "requested", by: halima.id, at: days(-1) }] },
  });
  project(musa, runningC, "Farm produce tracker", { problem: "Small farmers near Abuja do not know which buyers want what this week.", version: 2 });
  project(tobi, runningC, "Homework helper for JSS students", { problem: "Students get stuck on homework when nobody at home can help.", version: 2 });
  const pilotTitles = ["Community water tracker", "Mosque events board", "Clinic queue tracker", "Tutor finder", "Market day reminder", "Recipe saver", "Kano craft market directory", "Church choir rota"];
  pilotPeople.slice(0, 9).forEach((u, i) => {
    const p = project(u, pilotC, pilotTitles[i] ?? "Unfinished project", {
      problem: "A real problem in the learner's own community, written in their own words for the pilot cohort.", description: "A small, tested design for a mobile app, with a clickable prototype and notes from testing with real users.",
      review: i < 8 ? "approved" : "draft", finalSubmittedAt: i < 8 ? days(-118) : undefined, feedback: i < 8 ? [{ text: "Approved. A thoughtful, well-tested project.", by: ngozi.id, at: days(-116) }] : [], version: 8, updatedAt: days(-116),
    });
    if (i === 0) {
      const copy = { displayName: "Grace N.", title: "Community water tracker", problem: "In my street in Surulere, nobody knows when the public tap has water, so people queue for hours or miss it completely.", solution: "A shared board where neighbours mark when water is flowing and how long the queue is. I tested it with eight neighbours, who now check it before leaving home.", skills: ["User interviews", "Sketching", "Figma prototyping", "Usability testing"], imageUrls: [], demoUrl: "https://www.figma.com/proto/grace-water-tracker" };
      p.showcase = { status: "published", draft: copy, published: { ...copy, programme: pilotC.programme, cohortName: pilotC.name }, slug: "community-water-tracker-3f9a1c", learnerConsentAt: days(-114), rightsAcceptedAt: days(-114), publishedAt: days(-110),
        history: [{ type: "requested", by: u.id, at: days(-114) }, { type: "published", note: "A great example for future cohorts.", by: manager.id, at: days(-110) }] };
    }
  });

  // ---------- Certificates ----------
  const certificates: Certificate[] = pilotPeople.slice(0, 8).map((u, i) => ({
    id: oid("ce", i + 1), code: CERT_CODES[i], userId: u.id, cohortId: pilotC.id, title: `${pilotC.programme}: ${pilotC.name}`, nameOnCertificate: `${u.firstName} ${u.lastName}`,
    checks: { at: days(-112), attendance: 100 }, approvedBy: manager.id, createdAt: days(-112),
  }));

  // ---------- Resources and announcements ----------
  const resources: Resource[] = [];
  const resource = (cohort: Cohort, title: string, kind: string, url: string, note = "", published = true) =>
    resources.push({ id: oid("4e", resources.length + 1), cohortId: cohort.id, title, kind, url, note, published, createdBy: editor.id, createdAt: days(-12 + resources.length * 0.5) });
  resource(runningC, "Cohort handbook", "guide", "https://docs.google.com/document/d/rotagi-pd-handbook", "Everything about how the cohort runs. Read it in your first week.");
  resource(runningC, "Week 1 slides: understanding users", "slides", "https://docs.google.com/presentation/d/rotagi-pd-week1");
  resource(runningC, "User interview template", "template", "https://docs.google.com/document/d/rotagi-interview-template", "Make a copy before you edit it.");
  resource(runningC, "Session recordings", "recording", "https://www.youtube.com/playlist?list=rotagi-pd-c1");
  resource(runningC, "Google Classroom", "classroom", "https://classroom.google.com/c/rotagi-pd-c1", "Class code: pdc1rtg");
  resource(runningC, "Figma starter file", "link", "https://www.figma.com/community/file/rotagi-starter", "For week 3.", false);
  resource(pilotC, "Pilot handbook", "guide", "https://docs.google.com/document/d/rotagi-pilot-handbook");
  resource(openC, "Getting your laptop ready", "guide", "https://docs.google.com/document/d/rotagi-vibe-setup", "Draft: share once places are confirmed.", false);
  const announcements: Announcement[] = [];
  const notice = (cohort: Cohort, title: string, body: string, published: number | null, urgent = false) =>
    announcements.push({ id: oid("4a", announcements.length + 1), cohortId: cohort.id, title, body, urgent, publishedAt: published === null ? null : days(published), createdBy: editor.id, createdAt: days(published ?? -0.5) });
  notice(runningC, "Welcome to the cohort", "We are so glad you are here. Start with the \"get ready\" checklist on your overview, and say hello in the community.", -12);
  notice(runningC, "Prototyping session moved to Thursday", "Because of the public holiday, the prototyping session moves from Tuesday to Thursday at the same time. Your calendar file has the new time.", -3, true);
  notice(runningC, "\"Map your user's journey\" is due tomorrow", "Hand in what you have, even if it is not perfect. You can improve it if it is sent back.", -2);
  notice(runningC, "Demo day details", "Demo day is at the ROTAGI Hub in Ilorin, and online. Family and friends are welcome.", null);
  notice(pilotC, "Thank you, pilot cohort!", "Certificates are ready in your portal.", -112);

  // ---------- Help ----------
  const helpArticles: HelpArticle[] = HELP.map(([section, question, answer], i) => ({ id: oid("4b", i + 1), cohortId: null, section, question, answer, order: i, published: true, createdAt: days(-90), updatedAt: days(-90) }));
  helpArticles.push(
    { id: oid("4b", 13), cohortId: runningC.id, section: "Getting started", question: "Which design tool do we use?", answer: "We use Figma in the browser: it is free for learners. The Figma starter file is in Resources from week 3.", order: 13, published: true, createdAt: days(-12), updatedAt: days(-12) },
    { id: oid("4b", 14), cohortId: null, section: "Certificates", question: "Can I get a printed certificate?", answer: "Draft: waiting for a decision from the programme team.", order: 14, published: false, createdAt: days(-4), updatedAt: days(-4) },
  );
  const tickets: Ticket[] = [
    { id: oid("71", 1), userId: amina.id, cohortId: runningC.id, subject: "The recording for session 2 will not play", status: "answered", createdAt: days(-7), updatedAt: days(-6.5),
      messages: [{ text: "Hello, when I click the recording for \"Understanding your users\" it says the video is unavailable.", by: amina.id, staff: false, at: days(-7) }, { text: "Thanks for telling us, Amina. The link is fixed now: please try again from the Sessions page.", by: manager.id, staff: true, at: days(-6.5) }] },
    { id: oid("71", 2), userId: musa.id, cohortId: runningC.id, subject: "Receipt for my acceptance fee", status: "open", createdAt: days(-1), updatedAt: days(-1), messages: [{ text: "I paid the acceptance fee but deleted the email. Can I get the receipt again? My employer wants it.", by: musa.id, staff: false, at: days(-1) }] },
    { id: oid("71", 3), userId: zainab.id, cohortId: runningC.id, subject: "My laptop is being repaired", status: "open", createdAt: days(-0.4), updatedAt: days(-0.4), messages: [{ text: "My laptop is at the repair shop until next week. Can I join the sessions on my phone?", by: zainab.id, staff: false, at: days(-0.4) }] },
    { id: oid("71", 4), userId: yetunde.id, cohortId: runningC.id, subject: "Change my email address", status: "closed", createdAt: days(-15), updatedAt: days(-14), messages: [{ text: "Please change my email to my new one.", by: yetunde.id, staff: false, at: days(-15) }, { text: "Done. You can sign in with the new address now.", by: admin.id, staff: true, at: days(-14) }] },
  ];

  // ---------- Community ----------
  const posts: CommunityPost[] = [];
  const post = (u: User, text: string, when: number, extra: Partial<CommunityPost> = {}) => {
    const p: CommunityPost = { id: oid("9c", posts.length + 1), cohortId: runningC.id, authorId: u.id, parentId: null, text, status: "visible", reports: [], createdAt: days(when), ...extra };
    posts.push(p);
    return p;
  };
  const welcome = post(ngozi, "Welcome to the Product Design community! Introduce yourself: where are you joining from, and what problem would you love to solve?", -11);
  post(amina, "Hi everyone, I'm Amina from Ilorin. I want to make waiting for buses less painful!", -10.8, { parentId: welcome.id });
  post(chioma, "Chioma from Lagos. Markets and fair prices are my thing.", -10.6, { parentId: welcome.id });
  post(musa, "Musa here, from Abuja. I'm interested in tools for small farmers.", -10.2, { parentId: welcome.id });
  const icons = post(chioma, "Does anyone know a good free icon set to use in Figma?", -3);
  post(zainab, "I use the free Material Symbols plugin. Works well.", -2.8, { parentId: icons.id });
  post(emeka, "Good tip, Zainab. Iconify is also free and has thousands of icon sets.", -2.5, { parentId: icons.id });
  const sketch = post(amina, "Sharing my first sketches of the bus stop finder. Would love feedback on whether the map or the list is easier to understand!", -1);
  post(halima, "The list is easier for me, especially on a small phone.", -0.8, { parentId: sketch.id });
  post(samuel, "Is anyone else finding the journey map hard? I am not sure how much detail to put in.", -0.6, { reports: [{ by: david.id, reason: "Off topic", at: days(-0.5) }] });
  post(tobi, "Can someone explain what a user journey is? I didn't understand it in the session.", -0.1, { status: "pending" });
  post(david, "Selling cheap Figma pro accounts, message me on WhatsApp 0803 000 0000", -2, {
    status: "hidden", hiddenBy: null, hiddenReason: "Hidden automatically after 3 reports",
    reports: [{ by: amina.id, reason: "Spam", at: days(-1.9) }, { by: chioma.id, reason: "Selling things", at: days(-1.8) }, { by: halima.id, reason: "Spam and a phone number", at: days(-1.7) }],
  });

  // ---------- Safeguarding concerns ----------
  const concerns: Concern[] = [
    { id: oid("cf", 1), reporterId: tobi.id, message: "Someone in the community asked me for my phone number in a reply and then deleted it. I didn't give it but I felt uncomfortable.", status: "new", priority: "unassessed", history: [], createdAt: days(-0.2) },
    { id: oid("cf", 2), message: "I am a parent of a learner in the Product Design cohort. My daughter says another learner has been messaging her on WhatsApp late at night after getting her number from a session chat.", contact: "Parent, 0803 555 0101", status: "reviewing", priority: "urgent", assignedTo: safeguard.id, createdAt: days(-2),
      history: [{ type: "take", by: safeguard.id, at: days(-1.9) }, { type: "priority", priority: "urgent", by: safeguard.id, at: days(-1.9) }, { type: "note", text: "Called the parent back. Agreed to speak to the facilitator about session chat settings and to contact the other learner's guardian.", by: safeguard.id, at: days(-1.5) }] },
    { id: oid("cf", 3), reporterId: amina.id, message: "A post in the community had a phone number and was trying to sell accounts. I reported it but wanted to tell someone too.", status: "closed", priority: "routine", assignedTo: safeguard.id, createdAt: days(-1.8),
      history: [{ type: "take", by: safeguard.id, at: days(-1.6) }, { type: "priority", priority: "routine", by: safeguard.id, at: days(-1.6) }, { type: "close", text: "The post was hidden automatically after reports. Spoke to the learner who posted it about the community rules. No further action.", by: safeguard.id, at: days(-1.2) }] },
  ];

  // ---------- Audit log ----------
  const audit: AuditEntry[] = [];
  const log = (actor: User | undefined, action: string, targetType: string, targetId: string | undefined, when: number, detail?: unknown) =>
    audit.push({ id: oid("ae", audit.length + 1), actorId: actor?.id, action, targetType, targetId, detail, createdAt: days(when) });
  log(manager, "cohort.created", "Cohort", runningC.id, -70, { slug: runningC.slug });
  log(manager, "cohort.created", "Cohort", openC.id, -15, { slug: openC.slug });
  for (const a of applications) log(undefined, "application.submitted", "Application", a.id, Number(((Date.parse(a.createdAt) - Date.now()) / 86400000).toFixed(2)), { cohort: cohorts.find((c) => c.id === a.cohortId)!.slug });
  log(manager, "application.offered", "Application", rashidat.id, -4);
  log(manager, "application.offered", "Application", olumide.id, -4);
  log(manager, "application.waiver_approved", "Application", mariam.id, -4, { note: "Approved: student, no income." });
  log(undefined, "application.accepted", "Application", ahmed.id, -5);
  log(manager, "application.declined", "Application", funmi.id, -5);
  log(editor, "announcement.published", "Announcement", announcements[1].id, -3);
  log(manager, "session.updated", "SessionPlan", sessions[4].id, -3, { moved: true, relinked: false });
  log(manager, "session.cancelled", "SessionPlan", sessions[6].id, -1, { note: "Our guest is unwell." });
  log(ngozi, "attendance.recorded", "SessionPlan", held[2].id, -4, { changed: 12 });
  log(ngozi, "task.accepted", "TaskSubmission", submissions[0].id, -6);
  log(emeka, "task.accepted", "TaskSubmission", submissions[12].id, -1);
  log(amina, "attendance.appealed", "Attendance", attendance[1].id, -7);
  log(undefined, "community.auto_hidden", "CommunityPost", posts.at(-1)!.id, -1.7, { reports: 3 });
  log(undefined, "concern.raised", "Concern", concerns[0].id, -0.2);
  log(safeguard, "concern.updated", "Concern", concerns[1].id, -1.5, { type: "note" });
  log(finance, "payment.exported", "Payment", undefined, -6, { reason: "Monthly reconciliation", rows: 16 });
  log(admin, "user.roles_changed", "User", emeka.id, -20, { before: ["learner"], after: ["facilitator"], reason: "Joined as a facilitator for Vibe Coding" });
  log(admin, "user.staff_invited", "User", finance.id, -60, { roles: ["finance"], reason: "New finance officer" });
  log(manager, "showcase.published", "Project", projects.find((p) => p.showcase.status === "published")!.id, -110, { slug: "community-water-tracker-3f9a1c" });
  log(manager, "certificate.issued", "Certificate", certificates[0].id, -112, { userId: pilotPeople[0].id });
  audit.sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  return {
    seededAt: now, session: null, users, tokens, consents, cohorts, applications, enrolments, sessions, attendance, tasks, submissions, projects,
    resources, announcements, tickets, certificates, payments, concerns, helpArticles, posts, audit,
  };
}
