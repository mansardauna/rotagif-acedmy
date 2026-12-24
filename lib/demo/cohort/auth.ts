// routes/auth.js: sign-in, sign-out, the signed-in account, preferences, two-step setup, password reset and
// account activation. The session is the signed-in account's id in the stored data.
import { DEMO_PASSWORD, HttpError, reply, type createRouter } from "../core";
import { activateAccount, activationDetails } from "./journey";
import { audit, bool, db, email, publicUser, requireUser, text } from "./lib";
import { hex, ms, randomToken } from "./util";

type Router = ReturnType<typeof createRouter>;

const password = (v: unknown) => {
  const s = typeof v === "string" ? v : "";
  if (s.length < 10) throw new HttpError(400, "Password must be at least 10 characters");
  if (s.length > 72) throw new HttpError(400, "Password must be at most 72 characters");
  return s;
};

export function authRoutes(server: Router) {
  server.get("/auth/activate/:token", (req) => activationDetails(req.params.token));

  server.post("/auth/activate/:token", (req) => {
    const b = req.body;
    const pass = b.password === undefined ? undefined : password(b.password);
    const username = b.username === undefined ? undefined : text(b.username, "Username");
    if (username !== undefined && !/^[a-zA-Z0-9._-]{3,30}$/.test(username)) throw new HttpError(400, "Username: 3-30 letters, numbers, dot, dash or underscore");
    if (b.acceptTerms !== true) throw new HttpError(400, "Please accept the terms");
    const user = activateAccount(req.params.token, { password: pass, username });
    db().session = user.id;
    return reply(201, { user: publicUser(user) });
  });

  server.post("/auth/login", (req) => {
    const login = text(req.body.login, "Login", { min: 1, message: "Enter your email or username" }).toLowerCase();
    const pass = typeof req.body.password === "string" ? req.body.password : "";
    if (!pass) throw new HttpError(400, "Enter your password");
    const user = db().users.find((u) => u.email === login || u.username === login);
    // Every demo account takes the shared demo password; accounts made in the demo also take their own.
    if (!user || (pass !== DEMO_PASSWORD && pass !== user.password)) throw new HttpError(401, "Wrong sign-in details");
    if (user.status === "disabled") throw new HttpError(403, "This account is disabled");
    if (user.status === "pending_guardian") throw new HttpError(403, "Access is paused until a parent or guardian gives consent");
    // Two-step sign-in never blocks a demo account: no authenticator code is asked for.
    db().session = user.id;
    return { user: publicUser(user) };
  });

  server.post("/auth/logout", () => {
    db().session = null;
    return reply(204, {});
  });

  server.get("/auth/me", () => ({ user: publicUser(requireUser()) }));

  server.get("/auth/preferences", () => ({ reminders: requireUser().preferences?.reminders !== false }));

  server.put("/auth/preferences", (req) => {
    const user = requireUser();
    const reminders = bool(req.body.reminders, "Reminders");
    user.preferences = { reminders };
    audit(user.id, "account.preferences_updated", "User", user.id, { reminders });
    return { reminders };
  });

  // Any six-digit code is accepted in the demo: there is no real authenticator app to check against.
  const secrets = new Map<string, string>();
  server.post("/auth/mfa/setup", () => {
    const user = requireUser();
    if (user.mfaEnabled) throw new HttpError(409, "Two-step sign-in is already on");
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    const secret = Array.from(hex(16), (c, i) => alphabet[(parseInt(c, 16) * 2 + i) % 32]).join("");
    secrets.set(user.id, secret);
    const label = encodeURIComponent(`ROTAGI Cohort Portal:${user.email || user.username}`);
    return { secret, uri: `otpauth://totp/${label}?secret=${secret}&issuer=ROTAGI%20Cohort%20Portal` };
  });

  server.post("/auth/mfa/confirm", (req) => {
    const user = requireUser();
    const code = String(req.body.code ?? "").replace(/\s/g, "");
    if (!secrets.has(user.id) || !/^\d{6}$/.test(code)) throw new HttpError(400, "Wrong code");
    user.mfaEnabled = true;
    secrets.delete(user.id);
    audit(user.id, "account.mfa_enabled", "User", user.id);
    return { user: publicUser(user) };
  });

  server.post("/auth/forgot-password", (req) => {
    const address = email(req.body.email);
    const user = db().users.find((u) => u.email === address && u.status === "active");
    if (user) {
      const d = db();
      d.tokens = d.tokens.filter((t) => !(t.userId === user.id && t.purpose === "password_reset"));
      d.tokens.push({ token: randomToken(), purpose: "password_reset", userId: user.id, expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString() });
    }
    return { message: "If that account exists, a link has been sent." };
  });

  server.post("/auth/reset-password", (req) => {
    const token = text(req.body.token, "Token", { min: 10, message: "This link is invalid or has expired" });
    const pass = password(req.body.password);
    const used = db().tokens.find((t) => t.token === token && t.purpose === "password_reset" && !t.usedAt && ms(t.expiresAt) > Date.now());
    const user = used && db().users.find((u) => u.id === used.userId);
    if (!used || !user) throw new HttpError(400, "This link is invalid or has expired");
    used.usedAt = new Date().toISOString();
    user.password = pass;
    if (db().session === user.id) db().session = null;
    audit(user.id, "account.password_reset", "User", user.id);
    return { message: "Password updated. Please sign in." };
  });
}

