// routes/projects.js: the learner's private project workspace and staff review of projects and showcase pages.
import { HttpError, newId, now, reply, type createRouter } from "../core";
import { audit, db, found, isHttps, learnerCohort, nameOf, requireRole, requireUser, staffCohort, text } from "./lib";
import { decline, projectContext, publish, requestShowcase, showcaseConsent, unpublish } from "./showcase";
import type { Project, User } from "./types";

type Router = ReturnType<typeof createRouter>;

// Private evidence lives in the organisation's Google Drive. Only its reference is kept.
const DRIVE = /^https:\/\/(drive|docs)\.google\.com\//;
const driveId = (url: string) => url.match(/\/d\/([\w-]{10,})/)?.[1] ?? (() => { try { return new URL(url).searchParams.get("id"); } catch { return null; } })();
const link = (v: unknown) => {
  const s = text(v, "Link", { max: 500 });
  if (!isHttps(s)) throw new HttpError(400, "Links must start with https://");
  return s;
};

export function learnerProject(p: Project) {
  return {
    id: p.id, title: p.title, problem: p.problem, description: p.description, milestones: p.milestones, updates: [...p.updates].reverse(), evidence: p.evidence,
    review: p.review, finalSubmittedAt: p.finalSubmittedAt ?? null, feedback: p.feedback.map((f) => ({ text: f.text, at: f.at })), version: p.version,
    showcase: {
      status: p.showcase.status, draft: p.showcase.draft?.title ? p.showcase.draft : null, url: p.showcase.status === "published" ? `/showcase/${p.showcase.slug}` : null,
      history: p.showcase.history.map((h) => ({ type: h.type, note: h.note, at: h.at })),
    },
  };
}

function mine(user: User, cohortId: string) {
  const { cohort } = learnerCohort(user, cohortId);
  let project = db().projects.find((p) => p.userId === user.id && p.cohortId === cohort.id);
  if (!project) {
    project = { id: newId(), userId: user.id, cohortId: cohort.id, title: "", problem: "", description: "", milestones: [], updates: [], evidence: [], review: "draft", feedback: [], showcase: { status: "none", history: [] }, version: 0, updatedAt: now() };
    db().projects.push(project);
  }
  return { cohort, project };
}

function reviewable(user: User, pid: string) {
  const project = found(db().projects.find((p) => p.id === pid), "Project not found");
  staffCohort(user, project.cohortId);
  return project;
}

export function projectRoutes(server: Router) {
  server.get("/learn/:cohortId/project", (req) => ({ project: learnerProject(mine(requireUser(), req.params.cohortId).project) }));

  server.put("/learn/:cohortId/project", (req) => {
    const b = req.body;
    const title = text(b.title, "Title", { max: 120 });
    const problem = typeof b.problem === "string" ? b.problem : text(b.problem, "Problem");
    const description = typeof b.description === "string" ? b.description : text(b.description, "Description");
    if (problem.length > 4000 || description.length > 8000) throw new HttpError(400, "That is too long");
    if (!Array.isArray(b.milestones) || b.milestones.length > 20) throw new HttpError(400, "Up to 20 checkpoints");
    const milestones = b.milestones.map((m: { title?: unknown; status?: unknown }) => {
      if (!["todo", "doing", "done"].includes(String(m?.status))) throw new HttpError(400, "Choose a checkpoint status");
      return { title: text(m?.title, "Checkpoint", { min: 1, max: 160 }), status: m.status as "todo" | "doing" | "done" };
    });
    if (typeof b.version !== "number") throw new HttpError(400, "Reload and try again");
    const { project } = mine(requireUser(), req.params.cohortId);
    if (project.review === "submitted") throw new HttpError(409, "Your project is waiting for review. You can edit it again if changes are requested.");
    if (project.review === "approved") throw new HttpError(409, "Your project is approved, so it is frozen");
    if (project.version !== b.version) throw new HttpError(409, "This project was changed somewhere else. Reload to see the latest version.");
    Object.assign(project, { title, problem, description, milestones, version: project.version + 1, updatedAt: now() });
    return { project: learnerProject(project) };
  });

  server.post("/learn/:cohortId/project/updates", (req) => {
    const note = text(req.body.note, "Note", { min: 3, max: 4000 });
    const links = Array.isArray(req.body.links) ? req.body.links.slice(0, 5).map(link) : [];
    const { project } = mine(requireUser(), req.params.cohortId);
    project.updates.push({ note, links, at: now() });
    project.updatedAt = now();
    return reply(201, { project: learnerProject(project) });
  });

  server.post("/learn/:cohortId/project/evidence", (req) => {
    const label = text(req.body.label, "Label", { min: 2, max: 120 });
    const url = link(req.body.url);
    if (!DRIVE.test(url)) throw new HttpError(400, "Use a link to a file in the ROTAGI Google Drive folder you were given");
    const { project } = mine(requireUser(), req.params.cohortId);
    project.evidence.push({ label, url, driveFileId: driveId(url), at: now() });
    project.updatedAt = now();
    return reply(201, { project: learnerProject(project) });
  });

  server.post("/learn/:cohortId/project/submit", (req) => {
    const user = requireUser();
    const { project } = mine(user, req.params.cohortId);
    if (!project.title || project.problem.length < 20 || project.description.length < 20) throw new HttpError(400, "Add a title, the problem and a description before handing in");
    if (!["draft", "changes_requested"].includes(project.review)) throw new HttpError(409, "Your project is already handed in");
    Object.assign(project, { review: "submitted", finalSubmittedAt: now(), updatedAt: now() });
    audit(user.id, "project.submitted", "Project", project.id);
    return { project: learnerProject(project) };
  });

  server.post("/learn/:cohortId/project/showcase", (req) => {
    const b = req.body;
    const displayName = text(b.displayName, "Display name", { min: 2, max: 60, message: typeof b.displayName === "string" && b.displayName.trim().length >= 2 ? undefined : "Choose how your name appears (a first name or a nickname is fine)" });
    const title = text(b.title, "Title", { min: 3, max: 120 });
    const problem = text(b.problem, "The problem", { min: 20, max: 1200 });
    const solution = text(b.solution, "Your solution", { min: 20, max: 2000 });
    if (!Array.isArray(b.skills) || b.skills.length < 1 || b.skills.length > 10) throw new HttpError(400, "List between 1 and 10 skills");
    const skills = b.skills.map((s: unknown) => text(s, "Skill", { min: 2, max: 40 }));
    const imageUrls = (Array.isArray(b.imageUrls) ? b.imageUrls : []).slice(0, 4).map((u: unknown) => {
      const s = link(u);
      if (DRIVE.test(s)) throw new HttpError(400, "Use an approved screenshot address, not a Drive link");
      return s;
    });
    let demoUrl = "";
    if (b.demoUrl) { demoUrl = link(b.demoUrl); if (DRIVE.test(demoUrl)) throw new HttpError(400, "A Drive folder cannot be a demo link"); }
    if (b.agreeRights !== true) throw new HttpError(400, "Please confirm you agree to how your work is shown");
    if (b.wantPublic !== true) throw new HttpError(400, "Please confirm you want a public page");
    const user = requireUser();
    const { project } = mine(user, req.params.cohortId);
    requestShowcase(project, { displayName, title, problem, solution, skills, imageUrls, demoUrl }, user);
    return { project: learnerProject(project) };
  });

  server.post("/learn/:cohortId/project/showcase/withdraw", (req) => {
    const user = requireUser();
    const { project } = mine(user, req.params.cohortId);
    if (!["published", "in_review", "guardian_pending"].includes(project.showcase.status)) throw new HttpError(409, "There is nothing to withdraw");
    unpublish(project, user, "Withdrawn by the learner", "withdrawn");
    return { project: learnerProject(project) };
  });

  // ---------- Staff review ----------
  const teachers = () => requireRole("admin", "manager", "facilitator");

  server.get("/teach/cohorts/:id/projects", (req) => {
    const cohort = staffCohort(teachers(), req.params.id);
    return {
      projects: db().projects.filter((p) => p.cohortId === cohort.id).map((p) => ({ id: p.id, learner: nameOf(p.userId), title: p.title || "(no title yet)", review: p.review, showcase: p.showcase.status, updated: p.updatedAt })),
    };
  });

  server.get("/teach/projects/:pid", (req) => {
    const project = reviewable(teachers(), req.params.pid);
    const { child } = projectContext(project);
    const base = learnerProject(project);
    return {
      project: {
        ...base, learner: nameOf(project.userId), child, guardianShowcaseConsent: child ? Boolean(showcaseConsent(project)) : null,
        feedback: project.feedback.map((f) => ({ text: f.text, at: f.at, by: nameOf(f.by, "") ?? "" })),
        showcase: { ...base.showcase, slug: project.showcase.slug, history: project.showcase.history.map((h) => ({ type: h.type, note: h.note, at: h.at, by: nameOf(h.by) })) },
      },
    };
  });

  server.post("/teach/projects/:pid/review", (req) => {
    const outcome = req.body.outcome;
    if (!["comment", "changes_requested", "approved"].includes(outcome)) throw new HttpError(400, "Choose an outcome");
    const feedback = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (outcome !== "approved" && feedback.length < 5) throw new HttpError(400, "Write your feedback");
    const user = teachers();
    const project = reviewable(user, req.params.pid);
    if (outcome !== "comment" && project.review !== "submitted") throw new HttpError(409, "Only a handed-in project can be approved or sent back");
    if (feedback) project.feedback.push({ text: feedback, by: user.id, at: now() });
    if (outcome !== "comment") project.review = outcome;
    project.updatedAt = now();
    audit(user.id, `project.${outcome}`, "Project", project.id);
    return { review: project.review };
  });

  server.post("/teach/projects/:pid/showcase", (req) => {
    const action = req.body.action;
    if (!["publish", "decline", "unpublish"].includes(action)) throw new HttpError(400, "Choose an action");
    const note = typeof req.body.note === "string" ? req.body.note.trim() : "";
    if (action !== "publish" && note.length < 5) throw new HttpError(400, "Give a reason; the learner sees it");
    const user = requireRole("admin", "manager");
    const project = reviewable(user, req.params.pid);
    if (action === "publish") publish(project, user, note);
    if (action === "decline") decline(project, user, note);
    if (action === "unpublish") {
      if (project.showcase.status !== "published") throw new HttpError(409, "This page is not published");
      unpublish(project, user, note);
    }
    return { status: project.showcase.status, slug: project.showcase.slug };
  });
}
