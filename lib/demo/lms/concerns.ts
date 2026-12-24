// Child protection concerns (routes/concerns.js). Anyone can raise one; only Child Protection Officers read them.
import { HttpError, newId, now, reply, type createRouter } from "../core";
import { ageOn, audit, bad, db, fullName, isChild, me, oid, requireRole, text, userById, type Concern, type ConcernEntry } from "./db";

type Router = ReturnType<typeof createRouter>;
const RANK = { urgent: 0, unassessed: 1, routine: 2 };

function detail(c: Concern, viewerId: string) {
  const reporter = userById(c.reporterId);
  const consent = isChild(reporter) ? db().consents.filter((x) => x.childId === reporter!.id).sort((a, b) => b.grantedAt.localeCompare(a.grantedAt))[0] : undefined;
  return {
    id: c.id, receivedAt: c.createdAt, status: c.status, priority: c.priority, message: c.message, contact: c.contact || null,
    assignedTo: fullName(userById(c.assignedTo)), mine: c.assignedTo === viewerId,
    reporter: reporter
      ? {
          name: fullName(reporter), signIn: reporter.email || reporter.username, age: reporter.birthDate ? ageOn(reporter.birthDate) : null, child: isChild(reporter),
          guardian: consent ? { name: consent.giverName, relationship: consent.relationship, contact: consent.giverContact, withdrawn: Boolean(consent.withdrawnAt) } : null,
        }
      : null,
    history: c.history.map((h) => ({ type: h.type, text: h.text || null, to: h.to || null, priority: h.priority || null, by: fullName(userById(h.by)), at: h.at })),
  };
}

function findConcern(id: string) {
  const c = db().concerns.find((x) => x.id === oid(id, "Concern not found"));
  if (!c) throw new HttpError(404, "Concern not found");
  return c;
}

export function concernRoutes(r: Router) {
  r.post("/concerns", ({ body }) => {
    const message = text(body.message, "Please tell us a little more", 10, 4000);
    const contact = typeof body.contact === "string" ? body.contact.slice(0, 200) : undefined;
    const reporter = me();
    const concern: Concern = { id: newId(), reporterId: reporter?.id, message, contact, status: "new", priority: "unassessed", history: [], createdAt: now() };
    db().concerns.push(concern);
    audit(reporter?.id, "concern.raised", "Concern", concern.id);
    return reply(201, { reference: concern.id });
  });

  r.get("/concerns", ({ query }) => {
    const u = requireRole("safeguarding");
    const show = query.get("show") === "closed" ? "closed" : "open";
    const d = db();
    const found = d.concerns
      .filter((c) => (show === "closed" ? c.status === "closed" : c.status !== "closed"))
      .sort((a, b) => (show === "closed" ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)));
    if (show === "open") found.sort((a, b) => RANK[a.priority] - RANK[b.priority]);
    audit(u.id, "concern.list_viewed", "Concern");
    return {
      counts: { open: d.concerns.filter((c) => c.status !== "closed").length, closed: d.concerns.filter((c) => c.status === "closed").length },
      alertsSetUp: true,
      concerns: found.slice(0, 200).map((c) => ({
        id: c.id, receivedAt: c.createdAt, status: c.status, priority: c.priority, reporter: fullName(userById(c.reporterId)), child: isChild(userById(c.reporterId)),
        assignedTo: fullName(userById(c.assignedTo)), escalated: c.history.some((h) => h.type === "escalate"), excerpt: c.message.slice(0, 120),
      })),
    };
  });

  r.get("/concerns/:id", ({ params }) => {
    const u = requireRole("safeguarding");
    const c = findConcern(params.id);
    audit(u.id, "concern.viewed", "Concern", c.id);
    return detail(c, u.id);
  });

  r.post("/concerns/:id/actions", ({ params, body }) => {
    const u = requireRole("safeguarding");
    const c = findConcern(params.id);
    const type = body.type as ConcernEntry["type"];
    if (!Number.isInteger(body.seen) || body.seen < 0) bad("Reload the page and try again");
    const entry: ConcernEntry = { type, by: u.id, at: now() };
    const words = (v: unknown, m: string) => text(v, m, 3, 4000);
    if (type === "priority") {
      if (!["routine", "urgent"].includes(body.priority)) bad("Choose routine or urgent");
      entry.priority = body.priority;
    } else if (type === "note") entry.text = words(body.text, "Write the note");
    else if (type === "escalate") { entry.to = text(body.to, "Say who you escalated to", 3, 200); entry.text = words(body.text, "Say how you told them and what was agreed"); }
    else if (type === "close") entry.text = words(body.text, "Record the outcome before closing");
    else if (type === "reopen") entry.text = words(body.text, "Say why it is being reopened");
    else if (type !== "take") bad("Check the form");
    if (c.status === "closed" && type !== "reopen") throw new HttpError(409, "Reopen this concern before changing it");
    if (c.status !== "closed" && type === "reopen") throw new HttpError(409, "This concern is already open");
    if (c.history.length !== body.seen) throw new HttpError(409, "Someone else has updated this concern. Reload to see their entry.");
    c.status = type === "close" ? "closed" : type === "priority" ? c.status : "reviewing";
    if (type === "take") c.assignedTo = u.id;
    if (type === "priority") c.priority = body.priority;
    c.history.push(entry);
    audit(u.id, "concern.updated", "Concern", c.id, { type });
    return detail(c, u.id);
  });
}
