// Accounts as an administrator manages them, joining duplicates, and the audit log (routes/staff.js, services/merging.js).
import { HttpError, newId, now, reply, type createRouter } from "../core";
import {
  ageOn, audit, bad, CONSENT_POLICY, db, endSessions, fullName, isChild, isEmail, oid, randomToken, reasonOf, requireRole, STAFF_ROLES, text,
  userById, webBase, type Role, type User,
} from "./db";
import { askGuardian } from "./auth";
import { settleCourse } from "./learning";

type Router = ReturnType<typeof createRouter>;

const GIVEABLE: Role[] = ["learner", "author", "publisher", "safeguarding", "viewer", "admin"];
const PAGE = 25;

const row = (u: User) => ({
  id: u.id, name: fullName(u), signIn: u.email || u.username || (u.declinedUsername ? `${u.declinedUsername} (username released)` : null),
  roles: u.roles, status: u.status, child: isChild(u), joinedAt: u.createdAt,
});
const FILTERS: Record<string, (u: User) => boolean> = {
  all: () => true,
  staff: (u) => u.roles.some((r) => r !== "learner"),
  consent: (u) => ["pending_guardian", "declined"].includes(u.status),
  disabled: (u) => u.status === "disabled",
  merged: (u) => u.status === "merged",
};

function findUser(id: string) {
  const user = db().users.find((u) => u.id === oid(id, "Account not found"));
  if (!user) throw new HttpError(404, "Account not found");
  return user;
}
const notMerged = (t: User) => { if (t.status === "merged") throw new HttpError(409, "This account was joined to another. Make changes on the account that was kept."); };
const notSelf = (me: User, t: User) => { if (t.id === me.id) throw new HttpError(403, "Ask another administrator to change your own account"); };

// ---- Duplicates and joining ----------------------------------------------------------------------------------------
const learnerOnly = (u: User) => !u.roles.some((r) => STAFF_ROLES.includes(r));
const birthDay = (u: User) => (u.birthDate ? u.birthDate.slice(0, 10) : "");
const nameKey = (u: User) => `${u.firstName} ${u.lastName}`.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();

function probableDuplicates() {
  const byName = new Map<string, User[]>();
  for (const u of db().users.filter((x) => learnerOnly(x) && !["merged", "declined"].includes(x.status))) {
    const k = nameKey(u);
    if (!byName.has(k)) byName.set(k, []);
    byName.get(k)!.push(u);
  }
  const groups: User[][] = [];
  for (const people of byName.values()) {
    if (people.length < 2) continue;
    const dated = new Set(people.map(birthDay).filter(Boolean));
    if (dated.size <= 1) groups.push(people);
    else for (const date of dated) {
      const same = people.filter((u) => !birthDay(u) || birthDay(u) === date);
      if (same.length > 1) groups.push(same);
    }
  }
  return groups;
}

const earliest = (a?: string, b?: string) => (!a ? b : !b ? a : a < b ? a : b);

function mergeLearners(keep: User, merge: User) {
  if (keep.id === merge.id) bad("Choose two different accounts");
  for (const u of [keep, merge]) {
    if (u.status === "merged") throw new HttpError(409, `${u.firstName} ${u.lastName}'s account was already joined to another`);
    if (!learnerOnly(u)) throw new HttpError(409, "Only learner accounts can be joined. Remove the staff role first.");
  }
  if (keep.status === "disabled") throw new HttpError(409, "Enable the account you are keeping first");
  if (isChild(keep) !== isChild(merge)) throw new HttpError(409, "One account is under 18 and the other is not. Check these are the same person.");
  const d = db();
  merge.status = "merged";
  merge.mergedInto = keep.id;
  const moved = { enrolments: 0, progress: 0, certificates: 0 };
  const combined = { enrolments: 0, progress: 0, certificates: 0 };
  for (const e of d.enrolments.filter((x) => x.userId === merge.id)) {
    const mine = d.enrolments.find((x) => x.userId === keep.id && x.courseId === e.courseId);
    if (!mine) { e.userId = keep.id; moved.enrolments += 1; continue; }
    mine.createdAt = earliest(mine.createdAt, e.createdAt)!;
    mine.completedAt = earliest(mine.completedAt, e.completedAt);
    combined.enrolments += 1;
  }
  for (const p of d.progress.filter((x) => x.userId === merge.id)) {
    const mine = d.progress.find((x) => x.userId === keep.id && x.lessonId === p.lessonId);
    if (!mine) { p.userId = keep.id; moved.progress += 1; continue; }
    for (const f of ["contentViewedAt", "quizPassedAt", "assignmentPassedAt"] as const) mine[f] = earliest(mine[f], p[f]);
    if (!mine.completedAt && p.completedAt) Object.assign(mine, { completedAt: p.completedAt, completedVersion: p.completedVersion });
    mine.positionSeconds = Math.max(mine.positionSeconds || 0, p.positionSeconds || 0);
    combined.progress += 1;
  }
  for (const c of d.certificates.filter((x) => x.userId === merge.id)) {
    if (d.certificates.some((x) => x.userId === keep.id && x.courseId === c.courseId)) { combined.certificates += 1; continue; }
    c.userId = keep.id;
    moved.certificates += 1;
  }
  for (const e of d.enrolments.filter((x) => x.userId === keep.id && !x.completedAt)) {
    const course = d.courses.find((c) => c.id === e.courseId && c.published);
    if (course) settleCourse(keep.id, course);
  }
  return { moved, combined };
}

function findAccount(ref: unknown) {
  const value = text(ref, "Choose both accounts", 1, 200);
  const d = db();
  const user = /^[0-9a-f]{24}$/i.test(value) ? d.users.find((u) => u.id === value) : d.users.find((u) => u.email === value.toLowerCase() || u.username === value.toLowerCase());
  if (!user) throw new HttpError(404, `No account found for ${value}`);
  return user;
}

const HISTORY = ["user.changed", "account.registered", "account.mfa_enabled", "account.mfa_reset", "account.password_reset", "account.password_reset_issued", "consent.declined", "consent.resent"];
const AREAS = ["account", "user", "consent", "course", "module", "lesson", "register", "enrolment", "quiz", "assignment", "submission", "learner", "certificate", "report", "concern", "audit"];

export function adminRoutes(r: Router) {
  const admin = () => requireRole("admin");

  r.get("/admin/users", ({ query }) => {
    admin();
    const show = query.get("show") || "all";
    if (!FILTERS[show]) bad("Check the filters");
    const page = Math.max(1, Number(query.get("page")) || 1);
    const words = (query.get("q") || "").trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 5);
    const matches = db().users
      .filter(FILTERS[show])
      .filter((u) => words.every((w) => [u.firstName, u.lastName, u.email ?? "", u.username ?? ""].some((f) => f.toLowerCase().includes(w))))
      .sort((a, b) => a.firstName.localeCompare(b.firstName) || a.lastName.localeCompare(b.lastName) || a.id.localeCompare(b.id));
    return { total: matches.length, page, pages: Math.max(1, Math.ceil(matches.length / PAGE)), users: matches.slice((page - 1) * PAGE, page * PAGE).map(row) };
  });

  r.get("/admin/duplicates", () => {
    admin();
    const d = db();
    return {
      groups: probableDuplicates().map((people) => people.map((u) => ({ ...row(u), birthDate: u.birthDate ? u.birthDate.slice(0, 10) : null, enrolments: d.enrolments.filter((e) => e.userId === u.id).length }))),
    };
  });

  r.post("/admin/merge", ({ body }) => {
    const me = admin();
    const reason = reasonOf(body.reason);
    if (body.confirmed !== true) bad("Confirm these are the same person");
    const keep = findAccount(body.keep);
    const merge = findAccount(body.merge);
    notSelf(me, keep);
    notSelf(me, merge);
    const result = mergeLearners(keep, merge);
    endSessions(merge.id);
    audit(me.id, "user.merged", "User", merge.id, { into: keep.id, reason, ...result });
    return { keptId: keep.id, ...result };
  });

  r.get("/admin/users/:id", ({ params }) => {
    const me = admin();
    const user = findUser(params.id);
    const d = db();
    const history = d.audit
      .filter((h) =>
        (h.targetType === "User" && h.targetId === user.id && HISTORY.includes(h.action)) ||
        (h.targetType === "Consent" && h.detail?.childId === user.id) ||
        (h.action === "user.merged" && (h.targetId === user.id || h.detail?.into === user.id)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 30);
    const keptAs = userById(user.mergedInto);
    audit(me.id, "user.viewed", "User", user.id);
    return {
      user: { ...row(user), age: user.birthDate ? ageOn(user.birthDate) : null, twoStep: user.mfaEnabled, self: user.id === me.id },
      mergedInto: keptAs ? { id: keptAs.id, name: fullName(keptAs) } : null,
      joined: d.users.filter((u) => u.mergedInto === user.id).map((j) => ({ id: j.id, name: fullName(j), signIn: j.email || j.username })),
      consents: d.consents.filter((c) => c.childId === user.id).sort((a, b) => b.grantedAt.localeCompare(a.grantedAt)).map((c) => ({
        id: c.id, giverName: c.giverName, relationship: c.relationship, giverContact: c.giverContact, method: c.method, policyVersion: c.policyVersion,
        grantedAt: c.grantedAt, withdrawnAt: c.withdrawnAt || null, recordedBy: fullName(userById(c.recordedBy)), note: c.note || null,
      })),
      teaches: d.courses.filter((c) => c.instructorId === user.id).sort((a, b) => a.title.localeCompare(b.title)).map((c) => ({ id: c.id, title: c.title })),
      enrolments: d.enrolments.filter((e) => e.userId === user.id).length,
      history: history.map((h) => ({
        id: h.id, action: h.action === "user.merged" && h.targetId !== user.id ? "user.merged_in" : h.action, by: fullName(userById(h.actorId)), at: h.createdAt,
        reason: (h.detail?.reason as string) || null, roles: (h.detail?.roles as { from: string[]; to: string[] }) || null, disabled: (h.detail?.disabled as boolean | undefined) ?? null,
      })),
    };
  });

  r.patch("/admin/users/:id", ({ params, body }) => {
    const me = admin();
    const reason = reasonOf(body.reason);
    if (body.roles !== undefined && (!Array.isArray(body.roles) || !body.roles.length || body.roles.some((x: Role) => !GIVEABLE.includes(x)))) bad("Choose at least one role");
    const target = findUser(params.id);
    notSelf(me, target);
    notMerged(target);
    const change: Record<string, unknown> = { reason };
    const had = target.roles.includes("safeguarding");
    if (body.roles) {
      const roles = [...new Set(body.roles as Role[])];
      if (isChild(target) && roles.some((x) => x !== "learner")) bad("Someone under 18 cannot hold a staff role");
      if ([...roles].sort().join() !== [...target.roles].sort().join()) {
        change.roles = { from: [...target.roles], to: roles };
        target.roles = roles;
        // New staff in the demo get two-step sign-in already on, so their tools open straight away.
        if (roles.some((x) => STAFF_ROLES.includes(x))) target.mfaEnabled = true;
      }
    }
    if (body.disabled === true && target.status !== "disabled") { target.status = "disabled"; change.disabled = true; }
    if (body.disabled === false && target.status === "disabled") {
      const consented = isChild(target) && db().consents.some((c) => c.childId === target.id && !c.withdrawnAt);
      target.status = !isChild(target) || consented ? "active" : "pending_guardian";
      change.disabled = false;
    }
    if (!change.roles && change.disabled === undefined) bad("Nothing would change");
    endSessions(target.id);
    audit(me.id, "user.changed", "User", target.id, change);
    const hasNow = target.roles.includes("safeguarding");
    return { id: target.id, roles: target.roles, status: target.status, officersAlerted: had === hasNow ? null : true };
  });

  r.post("/admin/users/:id/consent", ({ params, body }) => {
    const me = admin();
    const giverName = text(body.giverName, "Give the guardian's name", 2, 100);
    const relationship = text(body.relationship, "Say how they are related to the child", 2, 40);
    const giverContact = text(body.giverContact, "Give a phone number or email for the guardian", 5, 150);
    const note = text(body.note, "Say how consent was obtained, for example where the signed form is kept", 10, 500);
    if (body.confirmed !== true) bad("Confirm that you have the guardian's consent");
    const child = findUser(params.id);
    notSelf(me, child);
    notMerged(child);
    if (!isChild(child)) throw new HttpError(409, "Consent is only recorded for someone under 18");
    if (child.status !== "pending_guardian") throw new HttpError(409, "This account is not waiting for consent");
    child.status = "active";
    const d = db();
    const consent = {
      id: newId(), childId: child.id, policyVersion: CONSENT_POLICY, giverName, relationship, giverContact, note, method: "staff_recorded" as const,
      recordedBy: me.id, grantedAt: now(), ...(isEmail(giverContact) && { withdrawToken: randomToken() }),
    };
    d.consents.push(consent);
    for (const t of d.tokens.filter((x) => x.userId === child.id && x.purpose === "guardian_consent" && !x.usedAt)) t.usedAt = now();
    audit(me.id, "consent.recorded", "Consent", consent.id, { childId: child.id });
    return reply(201, { status: "active" });
  });

  r.post("/admin/users/:id/password-reset", ({ params, body }) => {
    const me = admin();
    const reason = reasonOf(body.reason);
    const target = findUser(params.id);
    notSelf(me, target);
    notMerged(target);
    if (target.status !== "active") throw new HttpError(409, "Only an open account can have its password reset. Enable it, or record guardian consent, first.");
    const d = db();
    d.tokens = d.tokens.filter((t) => !(t.userId === target.id && t.purpose === "password_reset"));
    const token = randomToken();
    const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString();
    d.tokens.push({ token, userId: target.id, purpose: "password_reset", expiresAt, createdAt: now() });
    audit(me.id, "account.password_reset_issued", "User", target.id, { reason });
    return reply(201, { link: `${webBase()}/reset/${token}`, expiresAt });
  });

  r.post("/admin/users/:id/consent/resend", ({ params, body }) => {
    const me = admin();
    const reason = reasonOf(body.reason);
    let given;
    if (body.guardian) {
      const g = body.guardian;
      given = { name: text(g.name, "Guardian name is required", 2, 100), relationship: text(g.relationship, "Relationship is required", 2, 40), email: isEmail(g.email) ? String(g.email).trim() : bad("Enter a valid guardian email") };
    }
    const child = findUser(params.id);
    notSelf(me, child);
    notMerged(child);
    if (!isChild(child)) throw new HttpError(409, "Consent is only asked for someone under 18");
    if (!["pending_guardian", "declined"].includes(child.status)) throw new HttpError(409, "This account is not waiting for consent");
    const d = db();
    const earlier = d.tokens.filter((t) => t.userId === child.id && t.purpose === "guardian_consent").sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const guardian = given || child.guardian || earlier[0]?.data;
    if (!guardian?.email) bad("Give the guardian's name, relationship and email");
    const dayAgo = new Date(Date.now() - 86400000).toISOString();
    const fiveAgo = new Date(Date.now() - 5 * 60000).toISOString();
    if (earlier.filter((t) => t.createdAt > dayAgo).length >= 5 || (earlier[0] && earlier[0].createdAt > fiveAgo)) {
      throw new HttpError(429, "A consent link was sent very recently. Wait 5 minutes, and at most 5 links go out in a day.");
    }
    if (child.status === "declined") {
      if (child.declinedUsername && d.users.some((u) => u.username === child.declinedUsername)) throw new HttpError(409, "Their username has been used by another account since. Ask the family to register again.");
      child.status = "pending_guardian";
      if (child.declinedUsername) child.username = child.declinedUsername;
      delete child.declinedUsername;
    }
    for (const t of earlier.filter((x) => !x.usedAt)) t.usedAt = now();
    askGuardian(child, guardian!);
    child.guardian = guardian;
    audit(me.id, "consent.resent", "User", child.id, { reason });
    return { status: "pending_guardian", sentTo: guardian!.email };
  });

  r.post("/admin/users/:id/consent/withdraw", ({ params, body }) => {
    const me = admin();
    const reason = reasonOf(body.reason);
    const child = findUser(params.id);
    notSelf(me, child);
    notMerged(child);
    const live = db().consents.filter((c) => c.childId === child.id && !c.withdrawnAt);
    if (!live.length) throw new HttpError(409, "There is no consent to withdraw");
    for (const c of live) c.withdrawnAt = now();
    if (child.status === "active") child.status = "pending_guardian";
    endSessions(child.id);
    audit(me.id, "consent.withdrawn", "Consent", live[0].id, { childId: child.id, reason });
    return { status: "withdrawn" };
  });

  r.post("/admin/users/:id/two-step/reset", ({ params, body }) => {
    const me = admin();
    const reason = reasonOf(body.reason);
    const target = findUser(params.id);
    notSelf(me, target);
    notMerged(target);
    if (!target.mfaEnabled) throw new HttpError(409, "Two-step sign-in is not on for this account");
    target.mfaEnabled = false;
    endSessions(target.id);
    audit(me.id, "account.mfa_reset", "User", target.id, { reason });
    return { twoStep: false, officersAlerted: target.roles.includes("safeguarding") ? true : null };
  });

  // Child protection entries show only that something happened.
  r.get("/admin/audit", ({ query }) => {
    const me = admin();
    const get = (k: string) => query.get(k) || undefined;
    const area = get("area"), actor = get("actor"), about = get("about"), from = get("from"), to = get("to");
    if (area && !AREAS.includes(area)) bad("Choose an area from the list");
    if (actor && !/^[0-9a-f]{24}$/i.test(actor)) bad("Check the filters");
    if (about && !/^[0-9a-f]{24}$/i.test(about)) bad("Check the filters");
    const page = Math.max(1, Number(query.get("page")) || 1);
    const end = to ? new Date(new Date(`${to}T00:00:00Z`).getTime() + 86400000).toISOString() : null;
    const matches = db().audit
      .filter((e) => (!area || e.action.startsWith(`${area}.`)) && (!actor || e.actorId === actor) && (!about || e.targetId === about))
      .filter((e) => (!from || e.createdAt >= `${from}T00:00:00.000Z`) && (!end || e.createdAt < end))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const PER = 50;
    const entries = matches.slice((page - 1) * PER, page * PER);
    audit(me.id, "audit.viewed", undefined, undefined, { filters: { area, actor, about, from, to } });
    const sealed = (action: string) => action.startsWith("concern.");
    return {
      total: matches.length, page, pages: Math.max(1, Math.ceil(matches.length / PER)), areas: AREAS,
      entries: entries.map((e) => ({
        id: e.id, at: e.createdAt, action: e.action,
        actor: e.actorId ? { id: e.actorId, name: fullName(userById(e.actorId)) ?? "Account not found" } : null,
        targetType: e.targetType || null, targetId: sealed(e.action) ? null : e.targetId || null,
        detail: sealed(e.action) || e.detail == null ? null : JSON.stringify(e.detail).slice(0, 400),
      })),
    };
  });
}
