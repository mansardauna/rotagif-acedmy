// routes/concerns.js: child protection concerns, readable only by the safeguarding role. (Raising a concern is open
// to anyone; that route is in public.ts.)
import { HttpError, now, type createRouter } from "../core";
import { audit, db, found, fullName, requireRole, text, userById } from "./lib";
import type { Concern } from "./types";
import { ADULT_AGE, ageOn, ms } from "./util";

type Router = ReturnType<typeof createRouter>;
const officer = () => requireRole("safeguarding");
const isChild = (birthDate?: string) => Boolean(birthDate && ageOn(birthDate) < ADULT_AGE);
const RANK: Record<string, number> = { urgent: 0, unassessed: 1, routine: 2 };

function detail(c: Concern, viewerId: string) {
  const reporter = userById(c.reporterId);
  const child = isChild(reporter?.birthDate);
  const consent = child && reporter ? db().consents.filter((x) => x.childId === reporter.id).sort((a, b) => ms(b.grantedAt) - ms(a.grantedAt))[0] : undefined;
  return {
    id: c.id, receivedAt: c.createdAt, status: c.status, priority: c.priority, message: c.message, contact: c.contact || null,
    assignedTo: fullName(userById(c.assignedTo)), mine: c.assignedTo === viewerId,
    reporter: reporter
      ? {
          name: fullName(reporter), signIn: reporter.email || reporter.username, age: reporter.birthDate ? ageOn(reporter.birthDate) : null, child,
          guardian: consent ? { name: consent.giverName, relationship: consent.relationship, contact: consent.giverContact, withdrawn: Boolean(consent.withdrawnAt) } : null,
        }
      : null,
    history: c.history.map((h) => ({ type: h.type, text: h.text || null, to: h.to || null, priority: h.priority || null, by: fullName(userById(h.by)), at: h.at })),
  };
}

const ACTIONS: Record<string, { field?: "text" | "to"; message?: string }> = {
  take: {}, priority: {}, note: { message: "Write the note" }, escalate: { message: "Say how you told them and what was agreed" },
  close: { message: "Record the outcome before closing" }, reopen: { message: "Say why it is being reopened" },
};

export function concernRoutes(server: Router) {
  server.get("/concerns", (req) => {
    const user = officer();
    const show = req.query.get("show") ?? "open";
    if (!["open", "closed"].includes(show)) throw new HttpError(400, "Choose open or closed");
    const d = db();
    const open = d.concerns.filter((c) => c.status !== "closed");
    const closed = d.concerns.filter((c) => c.status === "closed");
    const list = (show === "closed" ? [...closed].sort((a, b) => ms(b.createdAt) - ms(a.createdAt)) : [...open].sort((a, b) => ms(a.createdAt) - ms(b.createdAt)))
      .slice(0, 200);
    if (show === "open") list.sort((a, b) => RANK[a.priority] - RANK[b.priority]);
    audit(user.id, "concern.list_viewed", "Concern");
    return {
      counts: { open: open.length, closed: closed.length },
      alertsSetUp: true,
      concerns: list.map((c) => {
        const reporter = userById(c.reporterId);
        return {
          id: c.id, receivedAt: c.createdAt, status: c.status, priority: c.priority, reporter: fullName(reporter), child: isChild(reporter?.birthDate),
          assignedTo: fullName(userById(c.assignedTo)), escalated: c.history.some((h) => h.type === "escalate"), excerpt: c.message.slice(0, 120),
        };
      }),
    };
  });

  server.get("/concerns/:id", (req) => {
    const user = officer();
    const c = found(db().concerns.find((x) => x.id === req.params.id), "Concern not found");
    audit(user.id, "concern.viewed", "Concern", c.id);
    return detail(c, user.id);
  });

  server.post("/concerns/:id/actions", (req) => {
    const b = req.body;
    const type = String(b.type ?? "");
    const rule = ACTIONS[type];
    if (!rule) throw new HttpError(400, "Choose an action");
    if (typeof b.seen !== "number" || !Number.isInteger(b.seen) || b.seen < 0) throw new HttpError(400, "Reload and try again");
    const words = (v: unknown, message: string) => text(v, "Text", { min: 3, max: 4000, message: typeof v === "string" && v.trim().length >= 3 ? undefined : message });
    const entry: Concern["history"][number] = { type, at: now() };
    if (type === "priority") {
      if (!["routine", "urgent"].includes(b.priority)) throw new HttpError(400, "Choose routine or urgent");
      entry.priority = b.priority;
    }
    if (type === "escalate") entry.to = words(b.to, "Say who you escalated to").slice(0, 200);
    if (rule.message) entry.text = words(b.text, rule.message);
    const user = officer();
    const c = found(db().concerns.find((x) => x.id === req.params.id), "Concern not found");
    if (c.status === "closed" && type !== "reopen") throw new HttpError(409, "Reopen this concern before changing it");
    if (c.status !== "closed" && type === "reopen") throw new HttpError(409, "This concern is already open");
    if (c.history.length !== b.seen) throw new HttpError(409, "Someone else has updated this concern. Reload to see their entry.");
    c.status = type === "close" ? "closed" : type === "priority" ? c.status : "reviewing";
    if (type === "take") c.assignedTo = user.id;
    if (type === "priority") c.priority = b.priority;
    c.history.push({ ...entry, by: user.id });
    audit(user.id, "concern.updated", "Concern", c.id, { type });
    return detail(c, user.id);
  });
}
