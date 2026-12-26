// The academy demo's data and the small helpers every route file shares. Mirrors the LMS API's models
// (rotagi-programme-lms/server/src/models.js) in a plain, JSON-friendly form kept in localStorage.
import { HttpError, newId, now } from "../core";

export type Role = "learner" | "author" | "publisher" | "admin" | "safeguarding" | "viewer" | "assessor";
export const STAFF_ROLES: Role[] = ["admin", "author", "publisher", "assessor", "safeguarding", "viewer"];
export type Status = "active" | "pending_guardian" | "declined" | "disabled" | "merged";
export type Guardian = { name: string; relationship: string; email: string };

export type User = {
  id: string; email?: string; username?: string; password: string; firstName: string; lastName: string; birthDate?: string;
  roles: Role[]; status: Status; guardian?: Guardian; declinedUsername?: string; mergedInto?: string;
  mfaEnabled: boolean; mfaPending?: string; notify: { progress: boolean; reminders: boolean }; createdAt: string;
};
export type Token = { token: string; userId: string; purpose: "password_reset" | "guardian_consent"; data?: Guardian; usedAt?: string; expiresAt: string; createdAt: string };
export type Consent = {
  id: string; childId: string; policyVersion: string; giverName: string; relationship: string; giverContact: string;
  method: "guardian_link" | "staff_recorded"; recordedBy?: string; note?: string; grantedAt: string; withdrawnAt?: string; withdrawToken?: string;
};
export type Question = { prompt: string; options: string[]; correct: number[] };
export type Content = {
  title: string; youtubeId: string | null; text: string; transcript: string; resources: { title: string; url: string }[];
  quiz: { passPercent: number; maxAttempts: number; questions: Question[] } | null;
  assignment: { instructions: string; allowText: boolean; allowFile: boolean } | null;
};
export type Course = { id: string; slug: string; title: string; summary: string; minAge: number; maxAge: number | null; sequential: boolean; published: boolean; instructorId?: string; createdAt: string };
export type Module = { id: string; courseId: string; title: string; order: number; createdAt: string };
export type Lesson = { id: string; courseId: string; moduleId: string; order: number; draft: Content; publishedVersion: number; draftRevision: number; publishedRevision: number; archived: boolean; createdAt: string };
export type Version = { lessonId: string; version: number; content: Content; publishedBy?: string; createdAt: string };
export type Enrolment = { id: string; userId: string; courseId: string; createdAt: string; completedAt?: string };
export type Progress = {
  id: string; userId: string; courseId: string; lessonId: string; positionSeconds: number; contentViewedAt?: string; quizPassedAt?: string;
  assignmentPassedAt?: string; completedAt?: string; completedVersion?: number; createdAt: string; updatedAt: string;
};
export type Attempt = { id: string; userId: string; lessonId: string; version: number; attempt: number; answers: number[][]; scorePercent: number; passed: boolean; createdAt: string };
export type Grant = { id: string; userId: string; lessonId: string; version: number; afterAttempts: number; extra: number; reason: string; grantedBy: string; createdAt: string };
export type Submission = {
  id: string; userId: string; courseId: string; lessonId: string; version: number; number: number; text: string;
  file?: { name: string; type: string; size: number }; status: "submitted" | "accepted" | "returned"; feedback?: string; reviewedBy?: string; reviewedAt?: string; createdAt: string;
};
export type Activity = { userId: string; courseId: string; day: string };
export type Certificate = { id: string; code: string; userId: string; courseId: string; courseTitle: string; nameOnCertificate: string; revokedAt?: string; createdAt: string };
export type ConcernEntry = { type: "take" | "priority" | "note" | "escalate" | "close" | "reopen"; text?: string; to?: string; priority?: string; by?: string; at: string };
export type Concern = {
  id: string; reporterId?: string; message: string; contact?: string; status: "new" | "reviewing" | "closed"; priority: "unassessed" | "routine" | "urgent";
  assignedTo?: string; history: ConcernEntry[]; createdAt: string;
};
export type Asset = {
  id: string; kind: "video" | "guide" | "file"; title: string; programme: string; youtubeId?: string; visibility: "public" | "unlisted" | "private" | "not_applicable";
  captions: boolean; transcriptReady: boolean; sourceLocation: string; owner: string; rights: string; notes: string; status: "proposed" | "approved" | "retired";
  createdBy: string; revision: number; history: { type: string; note?: string; by?: string; at: string }[]; updatedAt: string;
};
export type Audit = { id: string; actorId?: string; action: string; targetType?: string; targetId?: string; detail?: Record<string, unknown>; createdAt: string };

export type DB = {
  session: string | null;
  users: User[]; tokens: Token[]; consents: Consent[];
  courses: Course[]; modules: Module[]; lessons: Lesson[]; versions: Version[];
  enrolments: Enrolment[]; progress: Progress[]; attempts: Attempt[]; grants: Grant[]; submissions: Submission[]; activity: Activity[];
  certificates: Certificate[]; concerns: Concern[]; assets: Asset[]; settings: { welcomeVideo: { youtubeId: string; title: string } | null };
  audit: Audit[];
};

// The data in use: the store's, or the one the seed is building.
let source: (() => DB) | null = null;
let building: DB | null = null;
export const bindSource = (get: () => DB) => { source = get; };
export function buildWith<T>(d: DB, make: () => T): T {
  building = d;
  try { return make(); } finally { building = null; }
}
export const db = (): DB => {
  const d = building ?? source?.();
  if (!d) throw new Error("The academy demo has no data source");
  return d;
};

// ---- Small helpers -------------------------------------------------------------------------------------------------
export const CONSENT_POLICY = "draft-1";
export const ADULT_AGE = 18;
export const MINIMUM_AGE = 10;
export const PATHWAYS: Record<string, { name: string; min: number; max: number }> = {
  ignite: { name: "SHE Ignite", min: 10, max: 12 },
  blossom: { name: "SHE Blossom", min: 13, max: 15 },
  blaze: { name: "SHE Blaze", min: 16, max: 18 },
  ascend: { name: "SHE Ascend", min: 19, max: 40 },
};

export function ageOn(birthDate: string, when: Date | string = new Date()) {
  const b = new Date(birthDate);
  const n = new Date(when);
  let age = n.getUTCFullYear() - b.getUTCFullYear();
  if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}
export const isChild = (u?: User | null) => Boolean(u?.birthDate && ageOn(u.birthDate) < ADULT_AGE);
export const isEligible = (u: User, c: Course) => {
  if (!u.birthDate) return false;
  const age = ageOn(u.birthDate);
  return age >= c.minAge && (c.maxAge == null || age <= c.maxAge);
};
export function ageProblem(birthDate: string, pathway?: string) {
  const age = ageOn(birthDate);
  if (Number.isNaN(age) || age > 100) return "Enter a real date of birth";
  if (age < MINIMUM_AGE) return `Learners must be at least ${MINIMUM_AGE} years old to join ROTAGI Academy`;
  const p = pathway ? PATHWAYS[pathway] : undefined;
  if (p && (age < p.min || age > p.max)) return `${p.name} is for ages ${p.min} to ${p.max}. Choose the pathway for your age.`;
  return null;
}

export const fullName = (u?: User | null) => (u ? `${u.firstName} ${u.lastName}` : null);
export const userById = (id?: string | null) => (id ? db().users.find((u) => u.id === id) : undefined);
export const isStaff = (u: User) => u.roles.some((r) => STAFF_ROLES.includes(r));
// Demo staff accounts already have two-step sign-in on, so it never stands in a tester's way.
export const twoStepRequired = (u: User) => !u.mfaEnabled && isStaff(u);
export const randomToken = () => newId() + newId().slice(0, 8);
export const day = (date?: string | null) => (date ? new Date(date).toISOString().slice(0, 10) : "");

// Ids look like the real API's (24 hex characters), and anything else is "Not found", as there.
export function oid(value: unknown, message = "Not found") {
  if (!/^[0-9a-f]{24}$/i.test(String(value))) throw new HttpError(404, message);
  return String(value);
}

export function audit(actorId: string | undefined, action: string, targetType?: string, targetId?: string, detail?: Record<string, unknown>, at = now()) {
  const log = db().audit;
  log.push({ id: newId(), actorId, action, targetType, targetId: targetId ? String(targetId) : undefined, detail, createdAt: at });
  // Every look is recorded, so keep the log to a size localStorage can hold.
  if (log.length > 2000) log.splice(0, log.length - 2000);
}

export const publicUser = (u: User) => ({
  id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email, username: u.username, roles: u.roles,
  mfaEnabled: u.mfaEnabled, mfaRequired: twoStepRequired(u), linkedSite: false,
  pathway: u.birthDate ? Object.entries(PATHWAYS).find(([, p]) => { const age = ageOn(u.birthDate!); return age >= p.min && age <= p.max; })?.[0] ?? null : null,
});

// ---- Who is asking ---------------------------------------------------------------------------------------------------
export function me(): User | null {
  const u = userById(db().session);
  return u && u.status === "active" ? u : null;
}
export function requireUser(): User {
  const u = me();
  if (!u) throw new HttpError(401, "Please sign in");
  return u;
}
export function requireRole(...roles: Role[]): User {
  const u = requireUser();
  if (!u.roles.some((r) => roles.includes(r))) throw new HttpError(403, "Not allowed");
  if (twoStepRequired(u)) throw new HttpError(403, "Set up two-step sign-in first", { mfaRequired: true });
  return u;
}
export const has = (u: User, role: Role) => u.roles.includes(role);
// Signs an account out everywhere: in the demo, only this browser's session can be it.
export function endSessions(userId: string) { if (db().session === userId) db().session = null; }

// ---- Request checks with the API's own messages ----------------------------------------------------------------------
export const bad = (message: string, status = 400): never => { throw new HttpError(status, message); };
export function text(value: unknown, message: string, min = 1, max = 100000): string {
  if (typeof value !== "string") return bad(message);
  const t = value.trim();
  if (t.length < min) return bad(message);
  if (t.length > max) return bad(`Keep it under ${max} characters`);
  return t;
}
export const reasonOf = (value: unknown) => text(value, "Say why you are making this change", 3, 500);
export const isEmail = (v: unknown) => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const isDate = (v: unknown) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(v).getTime());
export const YOUTUBE = /^[A-Za-z0-9_-]{11}$/;

// Links in answers (certificate checks, reset links) point at this site's own academy pages.
export const webBase = () => `${typeof location !== "undefined" ? location.origin : "https://rotagif.com"}/academy`;
