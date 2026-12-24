// Signing in, signing up, account settings and guardian consent (routes/auth.js and routes/guardian.js).
import { HttpError, newId, now, reply, type createRouter } from "../core";
import {
  ADULT_AGE, CONSENT_POLICY, ageOn, ageProblem, audit, bad, db, endSessions, isDate, isEmail, PATHWAYS, publicUser,
  randomToken, requireUser, text, webBase, type Guardian, type User,
} from "./db";

type Router = ReturnType<typeof createRouter>;
const hours = (h: number) => new Date(Date.now() + h * 3600 * 1000).toISOString();

function password(value: unknown) {
  if (typeof value !== "string" || value.length < 10) bad("Password must be at least 10 characters");
  return value as string;
}

function guardianOf(value: unknown): Guardian | undefined {
  if (!value) return undefined;
  const g = value as Record<string, unknown>;
  const name = text(g.name, "Guardian name is required", 2, 100);
  const relationship = text(g.relationship, "Relationship is required", 2, 40);
  if (!isEmail(g.email)) bad("Enter a valid guardian email");
  return { name, relationship, email: String(g.email).trim().toLowerCase() };
}

// A child's account stays closed until a parent or guardian answers the emailed link.
export function askGuardian(user: User, guardian: Guardian, at = now()) {
  const token = randomToken();
  db().tokens.push({ token, userId: user.id, purpose: "guardian_consent", data: guardian, expiresAt: new Date(new Date(at).getTime() + 7 * 86400000).toISOString(), createdAt: at });
  return token;
}

const choices = (u: User) => ({ progress: u.notify.progress !== false, reminders: u.notify.reminders !== false, to: u.email ? "you" : u.guardian?.email ? "guardian" : null });

function pendingConsent(token: string) {
  const d = db();
  const request = d.tokens.find((t) => t.token === token && t.purpose === "guardian_consent" && !t.usedAt && t.expiresAt > now());
  const child = request && d.users.find((u) => u.id === request.userId);
  if (!request || !child) throw new HttpError(404, "This consent link is invalid or has expired");
  return { request, child };
}

export function authRoutes(r: Router) {
  r.post("/auth/register", ({ body }) => {
    const firstName = text(body.firstName, "First name is required", 1, 60);
    const lastName = text(body.lastName, "Last name is required", 1, 60);
    if (!isDate(body.birthDate)) bad("Enter your date of birth");
    password(body.password);
    if (body.email !== undefined && !isEmail(body.email)) bad("Enter a valid email");
    if (body.username !== undefined && !/^[a-zA-Z0-9._-]{3,30}$/.test(String(body.username).trim())) bad("Username: 3-30 letters, numbers, dot, dash or underscore");
    if (body.acceptTerms !== true) bad("Please accept the terms");
    if (body.pathway !== undefined && !PATHWAYS[body.pathway]) bad("Choose a pathway");
    const guardian = guardianOf(body.guardian);
    const problem = ageProblem(body.birthDate, body.pathway);
    if (problem) bad(problem);
    const child = ageOn(body.birthDate) < ADULT_AGE;
    if (child && !guardian) bad("A parent or guardian is needed for learners under 18");
    if (child && !body.username) bad("Choose a username");
    if (!child && !body.email) bad("Email is required");

    const email = child ? undefined : String(body.email).trim().toLowerCase();
    const username = body.username ? String(body.username).trim().toLowerCase() : undefined;
    const d = db();
    if (d.users.some((u) => (email && u.email === email) || (username && u.username === username))) {
      throw new HttpError(409, "Those sign-in details cannot be used. Try signing in or choose others.");
    }
    const user: User = {
      id: newId(), firstName, lastName, birthDate: body.birthDate, email, username, password: body.password, roles: ["learner"],
      status: child ? "pending_guardian" : "active", ...(child && { guardian }), mfaEnabled: false, notify: { progress: true, reminders: true }, createdAt: now(),
    };
    d.users.push(user);
    audit(user.id, "account.registered", "User", user.id, { child });
    if (child) {
      const token = askGuardian(user, guardian!);
      // No email leaves the demo: the guardian's link is returned so a tester can open it.
      return reply(201, { status: "pending_guardian", demoConsentLink: `${webBase()}/consent/${token}` });
    }
    d.session = user.id;
    return reply(201, { status: "active", user: publicUser(user) });
  });

  r.post("/auth/login", ({ body }) => {
    if (!body.login || typeof body.login !== "string") bad("Enter your email or username");
    if (!body.password || typeof body.password !== "string") bad("Enter your password");
    const login = body.login.trim().toLowerCase();
    const d = db();
    const user = d.users.find((u) => u.email === login || u.username === login);
    if (!user || user.password !== body.password) throw new HttpError(401, "Wrong sign-in details");
    if (user.status === "disabled") throw new HttpError(403, "This account is disabled");
    if (user.status === "merged") throw new HttpError(403, "This account was joined to your other account. Sign in with that one, or ask us for help.");
    if (user.status === "declined") throw new HttpError(403, "Your parent or guardian declined, so this account is closed. Ask us for help.");
    if (user.status === "pending_guardian") throw new HttpError(403, "Waiting for your parent or guardian to give consent");
    // The real API asks for the authenticator code here. The demo has no authenticator, so it lets testers straight in.
    d.session = user.id;
    return { user: publicUser(user) };
  });

  r.post("/auth/logout", () => { db().session = null; return reply(204, {}); });

  r.get("/auth/me", () => ({ user: publicUser(requireUser()) }));

  // rotagif.com sign-in needs the real site, which this demo does not have.
  r.post("/auth/site", ({ body }) => (body.silent ? reply(204, {}) : bad("Signing in with rotagif.com is not available in the demo. Use one of the demo accounts.", 503)));

  r.post("/auth/mfa/setup", () => {
    const user = requireUser();
    if (user.mfaEnabled) throw new HttpError(409, "Two-step sign-in is already on");
    const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const secret = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => B32[b % 32]).join("");
    user.mfaPending = secret;
    const label = encodeURIComponent(`ROTAGI LMS:${user.email || user.username}`);
    return { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=ROTAGI%20LMS` };
  });

  // Any six-digit code is accepted in the demo, since there is no real authenticator to check against.
  r.post("/auth/mfa/confirm", ({ body }) => {
    const user = requireUser();
    if (!user.mfaPending || !/^\d{6}$/.test(String(body.code ?? "").trim())) bad("Wrong code");
    user.mfaEnabled = true;
    delete user.mfaPending;
    audit(user.id, "account.mfa_enabled", "User", user.id);
    return { user: publicUser(user) };
  });

  r.post("/auth/forgot-password", ({ body }) => {
    if (!isEmail(body.email)) bad("Enter a valid email");
    const d = db();
    const user = d.users.find((u) => u.email === String(body.email).trim().toLowerCase() && u.status === "active");
    if (!user) return { message: "If that account exists, a link has been sent." };
    d.tokens = d.tokens.filter((t) => !(t.userId === user.id && t.purpose === "password_reset"));
    const token = randomToken();
    d.tokens.push({ token, userId: user.id, purpose: "password_reset", expiresAt: hours(0.5), createdAt: now() });
    // No email leaves the demo, so the link is shown here instead.
    return { message: `If that account exists, a link has been sent. (Demo: no email is sent. Open ${webBase()}/reset/${token} to set a new password.)` };
  });

  r.post("/auth/reset-password", ({ body }) => {
    if (typeof body.token !== "string" || body.token.length < 10) bad("This link is invalid or has expired");
    const pass = password(body.password);
    const d = db();
    const used = d.tokens.find((t) => t.token === body.token && t.purpose === "password_reset" && !t.usedAt && t.expiresAt > now());
    if (!used) bad("This link is invalid or has expired");
    used!.usedAt = now();
    const user = d.users.find((u) => u.id === used!.userId);
    if (user) user.password = pass;
    endSessions(used!.userId);
    audit(used!.userId, "account.password_reset", "User", used!.userId);
    return { message: "Password updated. Please sign in." };
  });

  r.get("/auth/notifications", () => choices(requireUser()));
  r.put("/auth/notifications", ({ body }) => {
    const user = requireUser();
    for (const [k, v] of Object.entries(body)) {
      if (!["progress", "reminders"].includes(k) || typeof v !== "boolean") bad("Check the form");
      user.notify[k as "progress" | "reminders"] = v as boolean;
    }
    return choices(user);
  });

  r.put("/auth/profile", ({ body }) => {
    const user = requireUser();
    const firstName = text(body.firstName, "First name is required", 1, 60);
    const lastName = text(body.lastName, "Last name is required", 1, 60);
    const before = `${user.firstName} ${user.lastName}`;
    Object.assign(user, { firstName, lastName });
    audit(user.id, "account.name_changed", "User", user.id, { before, after: `${firstName} ${lastName}` });
    return { user: publicUser(user) };
  });

  r.post("/auth/password", ({ body }) => {
    const user = requireUser();
    if (!body.current) bad("Enter your current password");
    const next = password(body.next);
    if (body.current !== user.password) bad("Your current password is not right");
    if (body.current === next) bad("Choose a password you have not used here");
    user.password = next;
    audit(user.id, "account.password_changed", "User", user.id);
    return { message: "Password changed. Other devices have been signed out." };
  });

  // ---- Guardian consent links --------------------------------------------------------------------------------------
  r.get("/guardian/consent/:token", ({ params }) => {
    const { request, child } = pendingConsent(params.token);
    return { childFirstName: child.firstName, guardianName: request.data?.name ?? "", policyVersion: CONSENT_POLICY };
  });

  r.post("/guardian/consent/:token", ({ params, body }) => {
    if (typeof body.agree !== "boolean") bad("Check the form");
    const { request, child } = pendingConsent(params.token);
    request.usedAt = now();
    if (!body.agree) {
      if (child.status === "pending_guardian") {
        child.status = "declined";
        child.declinedUsername = child.username;
        delete child.username;
      }
      audit(undefined, "consent.declined", "User", child.id);
      return { status: "declined" };
    }
    const consent = {
      id: newId(), childId: child.id, policyVersion: CONSENT_POLICY, giverName: request.data!.name, relationship: request.data!.relationship,
      giverContact: request.data!.email, method: "guardian_link" as const, grantedAt: now(), withdrawToken: randomToken(),
    };
    db().consents.push(consent);
    if (child.status === "pending_guardian") child.status = "active";
    audit(undefined, "consent.granted", "Consent", consent.id, { childId: child.id });
    return { status: "granted" };
  });

  r.post("/guardian/withdraw/:token", ({ params }) => {
    const d = db();
    const consent = d.consents.find((c) => c.withdrawToken === params.token && !c.withdrawnAt);
    if (!consent) throw new HttpError(404, "This link is invalid or consent was already withdrawn");
    consent.withdrawnAt = now();
    const child = d.users.find((u) => u.id === consent.childId);
    if (child?.status === "active") child.status = "pending_guardian";
    endSessions(consent.childId);
    audit(undefined, "consent.withdrawn", "Consent", consent.id, { childId: consent.childId });
    return { status: "withdrawn" };
  });
}
