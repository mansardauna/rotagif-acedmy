// routes/admin.js: the staff work queues, accounts and roles, and the audit log.
import { HttpError, newId, now, reply, type createRouter, type Req } from "../core";
import { anyStaff, audit, db, email, found, has, publicUser, requireRole, text, visibleCohorts, webBase } from "./lib";
import { ROLES, STAFF_ROLES, type User } from "./types";
import { ms, randomToken } from "./util";

type Router = ReturnType<typeof createRouter>;
const admins = () => requireRole("admin");
const reasonOf = (b: Req["body"]) => text(b.reason, "Reason", { min: 5, max: 1000, message: typeof b.reason === "string" && b.reason.trim().length >= 5 ? undefined : "Give a reason; it is kept in the audit log" });
const target = (id: string) => found(db().users.find((u) => u.id === id), "Account not found");
const signOut = (u: User) => { if (db().session === u.id) db().session = null; };

export function adminRoutes(server: Router) {
  // The work waiting for this person, by role. Each queue links to the cohort tab with the most waiting.
  server.get("/admin/queues", () => {
    const user = anyStaff();
    const d = db();
    const cohorts = visibleCohorts(user).filter((c) => c.status !== "closed");
    const ids = new Set(cohorts.map((c) => c.id));
    const queues: { key: string; label: string; count: number; href: string }[] = [];
    const add = (key: string, label: string, rows: { cohortId: string }[], tab: string) => {
      const per = new Map<string, number>();
      for (const r of rows) if (ids.has(r.cohortId)) per.set(r.cohortId, (per.get(r.cohortId) ?? 0) + 1);
      const total = [...per.values()].reduce((a, b) => a + b, 0);
      const top = [...per.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
      if (total) queues.push({ key, label, count: total, href: top ? `/manage/${top}?tab=${tab}` : "/manage" });
    };
    if (has(user, "admin", "manager")) {
      add("applications", "Applications to review", d.applications.filter((a) => ["submitted", "shortlisted"].includes(a.status)), "applications");
      add("waivers", "Fee waivers to decide", d.applications.filter((a) => a.waiver?.requestedAt && !a.waiver.decidedAt), "applications");
      add("showcase", "Project pages to approve", d.projects.filter((p) => p.showcase.status === "in_review"), "projects");
      const tickets = d.tickets.filter((t) => t.status === "open").length;
      if (tickets) queues.push({ key: "tickets", label: "Help requests", count: tickets, href: "/help-desk" });
    }
    if (has(user, "admin", "manager", "facilitator")) {
      add("attendance", "Check-ins to confirm", d.attendance.filter((a) => a.status === "pending" && a.checkedInAt), "sessions");
      add("appeals", "Absence explanations", d.attendance.filter((a) => a.appeal?.at && !a.appeal.outcome), "sessions");
      add("tasks", "Tasks to review", d.submissions.filter((s) => s.status === "submitted"), "tasks");
      add("projects", "Projects to review", d.projects.filter((p) => p.review === "submitted"), "projects");
    }
    if (has(user, "safeguarding")) {
      const fresh = d.concerns.filter((c) => c.status === "new").length;
      if (fresh) queues.push({ key: "concerns", label: "New concerns", count: fresh, href: "/child-protection" });
    }
    return { queues, cohorts: cohorts.map((c) => ({ id: c.id, name: c.name })) };
  });

  server.get("/admin/users", (req) => {
    admins();
    const q = (req.query.get("q") ?? "").trim().toLowerCase().slice(0, 80);
    const role = req.query.get("role") ?? "";
    const staff: readonly string[] = STAFF_ROLES;
    const users = db().users
      .filter((u) => (role === "staff" ? u.roles.some((r) => staff.includes(r)) : !role || u.roles.includes(role)))
      .filter((u) => !q || [u.email ?? "", u.username ?? "", u.firstName, u.lastName].some((v) => v.toLowerCase().includes(q)))
      .sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).slice(0, 200);
    return { users: users.map((u) => ({ ...publicUser(u), status: u.status })) };
  });

  // Staff are invited by an administrator. In the demo they sign in with the shared demo password straight away.
  server.post("/admin/users", (req) => {
    const b = req.body;
    const address = email(b.email);
    const firstName = text(b.firstName, "First name", { min: 1, max: 60 });
    const lastName = text(b.lastName, "Last name", { min: 1, max: 60 });
    const staff: readonly string[] = STAFF_ROLES;
    if (!Array.isArray(b.roles) || b.roles.length < 1 || !b.roles.every((r: unknown) => staff.includes(String(r)))) throw new HttpError(400, "Choose at least one staff role");
    const reason = reasonOf(b);
    const user = admins();
    if (db().users.some((u) => u.email === address)) throw new HttpError(409, "An account with that email exists. Change its roles instead.");
    const created: User = { id: newId(), email: address, firstName, lastName, roles: [...new Set(b.roles as string[])], status: "active", mfaEnabled: false, preferences: { reminders: true }, location: { city: "", state: "", country: "Nigeria", share: false }, createdAt: now() };
    db().users.push(created);
    db().tokens.push({ token: randomToken(), purpose: "password_reset", userId: created.id, expiresAt: new Date(Date.now() + 72 * 3600 * 1000).toISOString() });
    audit(user.id, "user.staff_invited", "User", created.id, { roles: created.roles, reason });
    return reply(201, { id: created.id });
  });

  server.get("/admin/users/:id", (req) => {
    admins();
    const user = target(req.params.id);
    const history = db().audit.filter((h) => (h.targetType === "User" && h.targetId === user.id) || h.actorId === user.id).sort((a, b) => ms(b.createdAt) - ms(a.createdAt)).slice(0, 50);
    return { user: { ...publicUser(user), status: user.status, createdAt: user.createdAt }, history: history.map((h) => ({ action: h.action, at: h.createdAt, byThem: h.actorId === user.id, detail: h.detail })) };
  });

  server.put("/admin/users/:id/roles", (req) => {
    const all: readonly string[] = ROLES;
    if (!Array.isArray(req.body.roles) || req.body.roles.length < 1 || !req.body.roles.every((r: unknown) => all.includes(String(r)))) throw new HttpError(400, "Choose at least one role");
    const reason = reasonOf(req.body);
    const me = admins();
    const user = target(req.params.id);
    if (user.id === me.id && !req.body.roles.includes("admin")) throw new HttpError(409, "You cannot remove your own administrator role");
    const before = user.roles;
    user.roles = [...new Set(req.body.roles as string[])];
    if (user.id !== me.id) signOut(user);
    audit(me.id, "user.roles_changed", "User", user.id, { before, after: user.roles, reason });
    return { user: publicUser(user) };
  });

  server.post("/admin/users/:id/status", (req) => {
    const status = req.body.status;
    if (!["active", "disabled"].includes(status)) throw new HttpError(400, "Choose active or disabled");
    const reason = reasonOf(req.body);
    const me = admins();
    const user = target(req.params.id);
    if (user.id === me.id) throw new HttpError(409, "You cannot disable your own account");
    if (user.status === "pending_guardian" && status === "active") throw new HttpError(409, "This account is waiting for guardian consent");
    user.status = status;
    if (status === "disabled") signOut(user);
    audit(me.id, `user.${status === "disabled" ? "disabled" : "enabled"}`, "User", user.id, { reason });
    return { status: user.status };
  });

  server.post("/admin/users/:id/two-step/reset", (req) => {
    const reason = reasonOf(req.body);
    const me = admins();
    const user = target(req.params.id);
    if (!user.mfaEnabled) throw new HttpError(409, "Two-step sign-in is not set up for this account");
    user.mfaEnabled = false;
    signOut(user);
    audit(me.id, "account.mfa_reset", "User", user.id, { reason });
    return { ok: true };
  });

  // A one-time link, shown once, to give to the learner or their guardian.
  server.post("/admin/users/:id/password-reset", (req) => {
    const reason = reasonOf(req.body);
    const me = admins();
    const user = target(req.params.id);
    if (user.id === me.id) throw new HttpError(409, "Use \"Forgot password\" for your own account");
    if (user.roles.includes("admin")) throw new HttpError(409, "The password of another administrator cannot be reset here");
    if (user.status === "disabled") throw new HttpError(409, "This account is disabled");
    const token = randomToken();
    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    const d = db();
    d.tokens = d.tokens.filter((t) => !(t.userId === user.id && t.purpose === "password_reset"));
    d.tokens.push({ token, purpose: "password_reset", userId: user.id, expiresAt });
    audit(me.id, "account.password_reset_issued", "User", user.id, { reason });
    return { resetUrl: `${webBase()}/reset/${token}`, expiresAt };
  });

  server.get("/admin/audit", (req) => {
    const me = admins();
    const area = req.query.get("area") || undefined;
    const about = req.query.get("about") || undefined;
    const page = Math.max(1, Number.parseInt(req.query.get("page") ?? "1", 10) || 1);
    if (area && !/^[a-z_]+$/.test(area)) throw new HttpError(400, "Choose an area");
    const per = 50;
    const all = db().audit.filter((e) => (!area || e.action.startsWith(`${area}.`)) && (!about || e.targetId === about)).sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
    const entries = all.slice((page - 1) * per, page * per);
    const result = {
      total: all.length, page, pages: Math.max(1, Math.ceil(all.length / per)),
      entries: entries.map((e) => {
        // Child protection entries show only that something happened.
        const hidden = e.action.startsWith("concern.");
        const actor = e.actorId ? db().users.find((u) => u.id === e.actorId) : undefined;
        return { id: e.id, at: e.createdAt, action: e.action, actor: e.actorId ? (actor ? `${actor.firstName} ${actor.lastName}` : "Account not found") : null, targetType: hidden ? null : (e.targetType ?? null), targetId: hidden ? null : (e.targetId ?? null), detail: hidden || !e.detail ? null : JSON.stringify(e.detail) };
      }),
    };
    audit(me.id, "audit.viewed", "AuditLog", null, { area: area ?? null, page });
    return result;
  });
}
