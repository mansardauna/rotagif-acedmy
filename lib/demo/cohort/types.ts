// The shape of the cohort portal's demo data: one object kept in the tester's browser (see store.ts).
// It mirrors the real portal's Mongoose models (rotagi-cohort-portal/server/src/models.js) with ids as
// 24-character hex strings and dates as ISO strings.

export type ID = string;
export type ISO = string;

export const STAFF_ROLES = ["admin", "manager", "facilitator", "editor", "viewer", "safeguarding", "finance"] as const;
export const ROLES = ["learner", ...STAFF_ROLES] as const;

export type Place = { city: string; state: string; country: string; share: boolean };

export interface User {
  id: ID; email?: string; username?: string; firstName: string; lastName: string; birthDate?: ISO;
  // Accounts made in the demo (activation, password reset) keep the password the tester chose. Every account
  // also signs in with the shared demo password.
  password?: string;
  roles: string[]; status: "active" | "pending_guardian" | "disabled";
  mfaEnabled: boolean; preferences: { reminders: boolean }; location: Place; createdAt: ISO;
}

export interface OneTimeToken {
  token: string; purpose: "password_reset" | "guardian_consent" | "activation";
  userId?: ID; applicationId?: ID; data?: { scope?: "showcase"; projectId?: ID };
  usedAt?: ISO; expiresAt: ISO;
}

export interface Consent {
  id: ID; applicationId: ID; childId?: ID; scope: "participation" | "showcase"; policyVersion: string;
  giverName: string; relationship: string; giverContact: string; method: "guardian_link" | "staff_recorded";
  recordedBy?: ID; note?: string; grantedAt: ISO; withdrawnAt?: ISO; withdrawToken?: string;
}

export type Question = { key: string; label: string; required: boolean; long: boolean };
export type Rules = { minAttendancePercent: number; lateCountsAsPresent: boolean; projectRequired: boolean; weights: { attendance: number; tasks: number; project: number } };
export type Fee = { amount: number; currency: string; daysToPay: number; waiversOffered: boolean; terms: string };

export interface Cohort {
  id: ID; slug: string; programme: string; name: string; summary: string; outline: string; expectations: string;
  startsOn: ISO; endsOn: ISO; timezone: string; capacity: number; minAge: number; maxAge?: number | null;
  applicationsOpenAt?: ISO | null; applicationsCloseAt?: ISO | null; questions: Question[]; facilitatorIds: ID[];
  rules: Rules; fee: Fee; communityEnabled: boolean; status: "draft" | "open" | "running" | "closed";
  createdAt: ISO; updatedAt: ISO;
}

export type HistoryEntry = { type: string; note?: string; by?: ID; at: ISO };

export interface Application {
  id: ID; cohortId: ID; reference: string;
  // The private status link's token. The real API keeps only a hash; the demo keeps it so seeded links work.
  token: string;
  firstName: string; lastName: string; email?: string; phone?: string; birthDate: ISO;
  answers: Record<string, string>; guardian?: { name: string; relationship: string; email: string };
  nameKey: string; status: string; duplicateOf?: ID;
  offer?: { amount: number; currency: string; dueAt: ISO | null; terms: string; offeredAt: ISO };
  waiver?: { requestedAt: ISO; reason: string; decidedAt?: ISO; decidedBy?: ID; approved?: boolean; note?: string };
  userId?: ID; history: HistoryEntry[]; createdAt: ISO; updatedAt: ISO;
}

export interface Enrolment {
  id: ID; userId: ID; cohortId: ID; applicationId?: ID; status: "active" | "completed" | "withdrawn"; completedAt?: ISO;
  onboarding: { expectationsReadAt?: ISO; calendarAddedAt?: ISO; helpSeenAt?: ISO }; createdAt: ISO;
}

export interface SessionPlan {
  id: ID; cohortId: ID; title: string; description: string; startsAt: ISO; endsAt: ISO; joinUrl: string; location: string;
  facilitatorIds: ID[]; materials: { label: string; url: string }[]; recordingUrl: string; attendanceRequired: boolean;
  status: "scheduled" | "cancelled"; changes: { note: string; by?: ID; at: ISO }[]; createdAt: ISO; updatedAt: ISO;
}

export interface Attendance {
  id: ID; sessionId: ID; cohortId: ID; userId: ID; status: string; checkedInAt?: ISO; verifiedBy?: ID; verifiedAt?: ISO;
  appeal?: { reason: string; at: ISO; outcome?: "upheld" | "rejected"; decidedBy?: ID; decidedAt?: ISO; note?: string };
  history: { from: string; to: string; reason: string; by?: ID; at: ISO }[];
}

export interface Task {
  id: ID; cohortId: ID; title: string; instructions: string; dueAt: ISO | null; answerType: "text" | "link" | "text_or_link";
  required: boolean; published: boolean; maxScore: number | null; rubric: { criterion: string; points: number }[]; createdAt: ISO;
}

export type Review = { outcome: "accepted" | "returned"; feedback: string; score?: number; rubricScores?: number[]; by?: ID; at: ISO };
export interface Submission {
  id: ID; taskId: ID; cohortId: ID; userId: ID; status: "submitted" | "accepted" | "returned";
  attempts: { text: string; link: string; at: ISO }[]; reviews: Review[]; updatedAt: ISO;
}

export type ShowcaseCopy = { displayName: string; title: string; problem: string; solution: string; skills: string[]; imageUrls: string[]; demoUrl?: string };
export interface Project {
  id: ID; userId: ID; cohortId: ID; title: string; problem: string; description: string;
  milestones: { title: string; status: "todo" | "doing" | "done" }[];
  updates: { note: string; links: string[]; at: ISO }[];
  evidence: { label: string; url: string; driveFileId?: string | null; at: ISO }[];
  review: "draft" | "submitted" | "changes_requested" | "approved"; finalSubmittedAt?: ISO;
  feedback: { text: string; by?: ID; at: ISO }[];
  showcase: {
    status: "none" | "requested" | "guardian_pending" | "in_review" | "published" | "unpublished" | "declined";
    draft?: ShowcaseCopy | null; published?: (ShowcaseCopy & { programme: string; cohortName: string }) | null;
    slug?: string; learnerConsentAt?: ISO; rightsAcceptedAt?: ISO; publishedAt?: ISO; history: HistoryEntry[];
  };
  version: number; updatedAt: ISO;
}

export interface Resource { id: ID; cohortId: ID; title: string; kind: string; url: string; note: string; published: boolean; createdBy?: ID; createdAt: ISO }
export interface Announcement { id: ID; cohortId: ID; title: string; body: string; urgent: boolean; publishedAt: ISO | null; createdBy?: ID; createdAt: ISO }
export interface Ticket { id: ID; userId: ID; cohortId?: ID; subject: string; status: "open" | "answered" | "closed"; messages: { text: string; by?: ID; staff: boolean; at: ISO }[]; createdAt: ISO; updatedAt: ISO }
export interface Certificate { id: ID; code: string; userId: ID; cohortId: ID; title: string; nameOnCertificate: string; checks?: unknown; approvedBy?: ID; revokedAt?: ISO; createdAt: ISO }

export interface Payment {
  id: ID; applicationId: ID; cohortId: ID; provider: "paystack" | "simulated"; reference: string; amount: number; currency: string;
  status: string; paidAt?: ISO; fees?: number | null; channel?: string | null;
  events: { source: "checkout" | "webhook" | "verify" | "staff"; status: string; note?: string; by?: ID; at: ISO }[];
  // What the simulated checkout was told to report ("success", "failed", "abandoned").
  outcome?: string; createdAt: ISO;
}

export interface Concern {
  id: ID; reporterId?: ID; message: string; contact?: string; status: "new" | "reviewing" | "closed";
  priority: "unassessed" | "routine" | "urgent"; assignedTo?: ID;
  history: { type: string; text?: string; to?: string; priority?: string; by?: ID; at: ISO }[]; createdAt: ISO;
}

export interface HelpArticle { id: ID; cohortId: ID | null; section: string; question: string; answer: string; order: number; published: boolean; createdAt: ISO; updatedAt: ISO }

export interface CommunityPost {
  id: ID; cohortId: ID; authorId: ID; parentId: ID | null; text: string; status: "visible" | "pending" | "hidden";
  hiddenBy?: ID | null; hiddenReason?: string | null; restoredAt?: ISO; reports: { by: ID; reason: string; at: ISO }[]; createdAt: ISO;
}

export interface AuditEntry { id: ID; actorId?: ID; action: string; targetType?: string; targetId?: string; detail?: unknown; createdAt: ISO }

export interface Db {
  seededAt: ISO;
  // The signed-in account (the real API keeps a session cookie).
  session: ID | null;
  users: User[]; tokens: OneTimeToken[]; consents: Consent[]; cohorts: Cohort[]; applications: Application[];
  enrolments: Enrolment[]; sessions: SessionPlan[]; attendance: Attendance[]; tasks: Task[]; submissions: Submission[];
  projects: Project[]; resources: Resource[]; announcements: Announcement[]; tickets: Ticket[]; certificates: Certificate[];
  payments: Payment[]; concerns: Concern[]; helpArticles: HelpArticle[]; posts: CommunityPost[]; audit: AuditEntry[];
}
