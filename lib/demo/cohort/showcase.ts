// The public capstone page (services/showcase.js): learner opt-in, guardian permission for a child, staff approval
// of a frozen copy, a stable address, withdrawal.
import { HttpError, newId, now } from "../core";
import { cohortOf, isChildApplicant } from "./journey";
import { audit, db, found } from "./lib";
import type { Consent, Project, ShowcaseCopy, User } from "./types";
import { ADULT_AGE, DAY, POLICY_VERSION, ageOn, hex, randomToken } from "./util";

const slugify = (s: string) => s.normalize("NFKD").replace(/[^\w\s-]/g, "").trim().toLowerCase().replace(/[\s_-]+/g, "-").slice(0, 50).replace(/-+$/, "") || "project";

export function projectContext(project: Project) {
  const cohort = cohortOf(project);
  const app = db().applications.find((a) => a.userId === project.userId && a.cohortId === project.cohortId);
  if (app) return { cohort, app, child: isChildApplicant(app, cohort) };
  const user = db().users.find((u) => u.id === project.userId);
  const child = !user?.birthDate || ageOn(user.birthDate, new Date(cohort.startsOn)) < ADULT_AGE;
  return { cohort, app, child };
}

export function showcaseConsent(project: Project) {
  const { app } = projectContext(project);
  return app ? db().consents.find((c) => c.applicationId === app.id && c.scope === "showcase" && !c.withdrawnAt) : undefined;
}

export function requestShowcase(project: Project, draft: ShowcaseCopy, user: User) {
  if (project.review !== "approved") throw new HttpError(409, "Your final project must be approved before it can be shown publicly");
  if (["in_review", "guardian_pending"].includes(project.showcase.status)) throw new HttpError(409, "Your request is already waiting");
  const { app, child } = projectContext(project);
  const needGuardian = child && !showcaseConsent(project);
  if (needGuardian && !app?.guardian?.email) throw new HttpError(409, "No guardian is on record. Ask programme staff for help.");
  const at = now();
  Object.assign(project.showcase, { draft, learnerConsentAt: at, rightsAcceptedAt: at, status: needGuardian ? "guardian_pending" : "in_review" });
  project.showcase.history.push({ type: project.showcase.published?.title ? "edited" : "requested", by: user.id, at });
  if (needGuardian) project.showcase.history.push({ type: "guardian_pending", at });
  project.updatedAt = at;
  audit(user.id, "showcase.requested", "Project", project.id, { needGuardian });
  if (needGuardian && app) {
    const d = db();
    d.tokens = d.tokens.filter((t) => !(t.applicationId === app.id && t.purpose === "guardian_consent" && !t.usedAt && t.data?.scope === "showcase"));
    d.tokens.push({ token: randomToken(), purpose: "guardian_consent", applicationId: app.id, data: { scope: "showcase", projectId: project.id }, expiresAt: new Date(Date.now() + 14 * DAY).toISOString() });
  }
}

export function guardianShowcaseDetails(projectId: string) {
  const project = db().projects.find((p) => p.id === projectId);
  if (!project || project.showcase.status !== "guardian_pending") throw new HttpError(404, "This request is no longer waiting");
  return { page: project.showcase.draft };
}

export function guardianShowcaseAnswer(projectId: string, app: { id: string; userId?: string; guardian?: { name: string; relationship: string; email: string } }, agree: boolean) {
  const project = db().projects.find((p) => p.id === projectId);
  if (!project || project.showcase.status !== "guardian_pending") throw new HttpError(409, "This request is no longer waiting");
  const at = now();
  if (!agree) {
    project.showcase.status = "declined";
    project.showcase.history.push({ type: "declined", note: "Guardian did not give permission", at });
    return { status: "declined" };
  }
  const consent: Consent = {
    id: newId(), applicationId: app.id, childId: app.userId, scope: "showcase", policyVersion: POLICY_VERSION, giverName: app.guardian!.name,
    relationship: app.guardian!.relationship, giverContact: app.guardian!.email, method: "guardian_link", grantedAt: at, withdrawToken: randomToken(),
  };
  db().consents.push(consent);
  project.showcase.status = "in_review";
  project.showcase.history.push({ type: "guardian_given", at });
  audit(undefined, "consent.granted", "Consent", consent.id, { scope: "showcase", projectId: project.id });
  return { status: "granted" };
}

export function publish(project: Project, staff: User, note: string) {
  if (project.showcase.status !== "in_review") throw new HttpError(409, "Nothing is waiting for review");
  const { cohort, child } = projectContext(project);
  if (child && !showcaseConsent(project)) throw new HttpError(409, "A guardian has not given permission");
  const d = found(project.showcase.draft, "Nothing is waiting for review", 409);
  if (!project.showcase.slug) {
    for (;;) {
      const slug = `${slugify(d.title)}-${hex(3)}`;
      if (!db().projects.some((p) => p.showcase.slug === slug)) { project.showcase.slug = slug; break; }
    }
  }
  const at = now();
  Object.assign(project.showcase, { published: { ...d, programme: cohort.programme, cohortName: cohort.name }, status: "published", publishedAt: at });
  project.showcase.history.push({ type: "published", note, by: staff.id, at });
  audit(staff.id, "showcase.published", "Project", project.id, { slug: project.showcase.slug });
}

export function decline(project: Project, staff: User, note: string) {
  if (project.showcase.status !== "in_review") throw new HttpError(409, "Nothing is waiting for review");
  project.showcase.status = "declined";
  project.showcase.history.push({ type: "declined", note, by: staff.id, at: now() });
  audit(staff.id, "showcase.declined", "Project", project.id, { note });
}

export function unpublish(project: Project, actor: User | null, note: string, type = "unpublished") {
  project.showcase.status = "unpublished";
  project.showcase.published = null;
  project.showcase.history.push({ type, note, by: actor?.id, at: now() });
  audit(actor?.id, `showcase.${type}`, "Project", project.id, { note });
}

export function unpublishForConsent(consent: Consent) {
  const app = db().applications.find((a) => a.id === consent.applicationId);
  if (!app?.userId) return;
  const project = db().projects.find((p) => p.userId === app.userId && p.cohortId === app.cohortId);
  if (project && ["published", "in_review"].includes(project.showcase.status)) unpublish(project, null, "Guardian withdrew permission", "withdrawn");
}

export function publicPage(project: Project) {
  const p = project.showcase.published!;
  return {
    slug: project.showcase.slug, displayName: p.displayName, title: p.title, problem: p.problem, solution: p.solution, skills: p.skills, imageUrls: p.imageUrls,
    demoUrl: p.demoUrl, programme: p.programme, cohortName: p.cohortName, publishedAt: project.showcase.publishedAt,
  };
}
