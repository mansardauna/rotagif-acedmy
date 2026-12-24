// What the real portal's lib/ and middleware/ do (access.js, audit.js, auth.js, http.js), for the demo:
// who is signed in, which roles may call a route, which cohorts a person may see, the audit log, and checks on input.
import { HttpError, newId, now } from "../core";
import { db } from "./store";
import { STAFF_ROLES, type Cohort, type Enrolment, type User } from "./types";

export { db };

// ---------- Signed-in person and roles ----------
const STAFF: readonly string[] = STAFF_ROLES;
export const has = (u: User, ...roles: string[]) => u.roles.some((r) => roles.includes(r));
export const isStaff = (u: User) => u.roles.some((r) => STAFF.includes(r));

export function currentUser(): User | null {
  const d = db();
  const u = d.users.find((x) => x.id === d.session);
  return u && u.status === "active" ? u : null;
}
export function requireUser(): User {
  const u = currentUser();
  if (!u) throw new HttpError(401, "Please sign in");
  return u;
}
// Every staff role is exempt from two-step sign-in in the demo, so it never locks a tester out.
export function requireRole(...roles: string[]): User {
  const u = requireUser();
  if (!has(u, ...roles)) throw new HttpError(403, "Not allowed");
  return u;
}
export const anyStaff = () => requireRole(...STAFF_ROLES);

export const publicUser = (u: User) => ({
  id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email, username: u.username, roles: u.roles, mfaEnabled: u.mfaEnabled, mfaRequired: false,
});

export const userById = (id?: string | null) => (id ? db().users.find((u) => u.id === id) : undefined);
export const fullName = (u?: User | null) => (u ? `${u.firstName} ${u.lastName}` : null);
export const nameOf = (id?: string | null, missing = "Account not found") => (id ? (fullName(userById(id)) ?? missing) : null);

// ---------- Cohort access (lib/access.js) ----------
const ALL_COHORTS = ["admin", "manager", "editor", "viewer", "finance", "safeguarding"];
export const seesCohort = (u: User, c: Cohort) => has(u, ...ALL_COHORTS) || c.facilitatorIds.includes(u.id);
export const visibleCohorts = (u: User) => db().cohorts.filter((c) => seesCohort(u, c));

export function staffCohort(u: User, id: string): Cohort {
  const c = db().cohorts.find((x) => x.id === id);
  if (!c || !seesCohort(u, c)) throw new HttpError(404, "Cohort not found");
  return c;
}
export function learnerCohort(u: User, id: string): { cohort: Cohort; enrolment: Enrolment } {
  const enrolment = db().enrolments.find((e) => e.userId === u.id && e.cohortId === id && e.status !== "withdrawn");
  const cohort = enrolment && db().cohorts.find((c) => c.id === id);
  if (!enrolment || !cohort) throw new HttpError(404, "Cohort not found");
  return { cohort, enrolment };
}

// ---------- Audit log ----------
export function audit(actorId: string | undefined, action: string, targetType?: string, targetId?: string | null, detail?: unknown) {
  db().audit.push({ id: newId(), actorId, action, targetType, targetId: targetId ?? undefined, detail, createdAt: now() });
}

// ---------- Finding records ----------
export function found<T>(value: T | undefined | null, message = "Not found", status = 404): T {
  if (value === undefined || value === null) throw new HttpError(status, message);
  return value;
}

// ---------- Checking input (the real API uses zod) ----------
type TextOpts = { min?: number; max?: number; message?: string; optional?: boolean };
// A trimmed string. With `optional`, a missing value gives "" (zod's .default("")).
export function text(v: unknown, label: string, { min = 0, max = 100000, message, optional }: TextOpts = {}): string {
  if (v === undefined || v === null) {
    if (optional) return "";
    throw new HttpError(400, message ?? `${label} is required`);
  }
  if (typeof v !== "string") throw new HttpError(400, message ?? `${label} must be text`);
  const s = v.trim();
  if (s.length < min) throw new HttpError(400, message ?? (min <= 1 ? `${label} is required` : `${label} must be at least ${min} characters`));
  if (s.length > max) throw new HttpError(400, `${label} must be at most ${max} characters`);
  return s;
}
export function oneOf<T extends string>(v: unknown, list: readonly T[], message: string): T {
  if (typeof v !== "string" || !list.includes(v as T)) throw new HttpError(400, message);
  return v as T;
}
export function bool(v: unknown, label: string, fallback?: boolean): boolean {
  if (v === undefined && fallback !== undefined) return fallback;
  if (typeof v !== "boolean") throw new HttpError(400, `${label} must be true or false`);
  return v;
}
export function int(v: unknown, label: string, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isInteger(v)) throw new HttpError(400, `${label} must be a whole number`);
  if (v < min || v > max) throw new HttpError(400, `${label} must be between ${min} and ${max}`);
  return v;
}
export const isHttps = (u: string) => /^https:\/\/\S+$/.test(u);
// A link that must start https://, or may be empty when `empty` is set.
export function https(v: unknown, label: string, empty = false): string {
  const s = text(v, label, { max: 500, optional: empty });
  if (s === "" && empty) return "";
  if (!isHttps(s)) throw new HttpError(400, "Links must start with https://");
  return s;
}
export const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const isDateTime = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v));
export const isId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{24}$/i.test(v);
export const isEmail = (v: unknown): v is string => typeof v === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export function email(v: unknown, message = "Enter a valid email"): string {
  if (!isEmail(v)) throw new HttpError(400, message);
  return v.trim().toLowerCase();
}

// ---------- Files ----------
export const csvCell = (v: unknown) => (v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
// Where links in emails would point: the portal pages on this site.
export const webBase = () => (typeof location !== "undefined" ? `${location.origin}/cohort` : "/cohort");
