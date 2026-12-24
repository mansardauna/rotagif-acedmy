// routes/community.js: the moderated cohort community. Posts and replies in the open, no private messages.
// A learner under 18 posts for approval first; reports from three people hide a post until staff look at it.
import { HttpError, newId, now, reply, type createRouter } from "../core";
import { audit, db, found, isId, isStaff, requireRole, requireUser, staffCohort, userById } from "./lib";
import type { CommunityPost, User } from "./types";
import { ADULT_AGE, ageOn, ms } from "./util";

type Router = ReturnType<typeof createRouter>;
const POSTS_PER_HOUR = 20;
const REPORTS_TO_HIDE = 3;

function communityCohort(user: User, id: string) {
  const d = db();
  const enrolment = d.enrolments.find((e) => e.userId === user.id && e.cohortId === id && e.status !== "withdrawn");
  let cohort = enrolment ? d.cohorts.find((c) => c.id === id) : undefined;
  const staff = !cohort && isStaff(user);
  if (staff) { try { cohort = staffCohort(user, id); } catch { cohort = undefined; } }
  if (!cohort) throw new HttpError(404, "Cohort not found");
  if (!cohort.communityEnabled) throw new HttpError(404, "The community is not turned on for this cohort");
  return cohort;
}

const needsApproval = (u: User) => !isStaff(u) && (!u.birthDate || ageOn(u.birthDate) < ADULT_AGE);

const author = (id: string) => {
  const p = userById(id);
  return p ? { name: `${p.firstName} ${p.lastName ? `${p.lastName[0].toUpperCase()}.` : ""}`.trim(), staff: isStaff(p) } : null;
};

const postOut = (me: string) => (p: CommunityPost) => ({
  id: p.id, author: author(p.authorId)?.name ?? "Former member", staff: author(p.authorId)?.staff ?? false, text: p.text, at: p.createdAt, mine: p.authorId === me, status: p.status,
});

// Threads newest first, replies oldest first.
function threads<T>(posts: CommunityPost[], shape: (p: CommunityPost) => T) {
  const top = posts.filter((p) => !p.parentId).sort((a, b) => ms(b.createdAt) - ms(a.createdAt));
  const replies = posts.filter((p) => p.parentId).sort((a, b) => ms(a.createdAt) - ms(b.createdAt));
  return top.map((t) => ({ ...shape(t), replies: replies.filter((r) => r.parentId === t.id).map(shape) }));
}

export function communityRoutes(server: Router) {
  server.get("/learn/:cohortId/community", (req) => {
    const user = requireUser();
    const cohort = communityCohort(user, req.params.cohortId);
    const posts = db().posts.filter((p) => p.cohortId === cohort.id && (p.status === "visible" || (p.status === "pending" && p.authorId === user.id)));
    return { posts: threads(posts, postOut(user.id)) };
  });

  server.post("/learn/:cohortId/community", (req) => {
    const message = typeof req.body.text === "string" ? req.body.text.trim() : "";
    if (!message) throw new HttpError(400, "Write something first");
    if (message.length > 2000) throw new HttpError(400, "Posts can be up to 2000 characters");
    const parentId = req.body.parentId ?? null;
    if (parentId !== null && !isId(parentId)) throw new HttpError(400, "That post is not available to reply to");
    const user = requireUser();
    const cohort = communityCohort(user, req.params.cohortId);
    const d = db();
    if (parentId && !d.posts.some((p) => p.id === parentId && p.cohortId === cohort.id && !p.parentId && p.status === "visible")) throw new HttpError(404, "That post is not available to reply to");
    const recent = d.posts.filter((p) => p.authorId === user.id && ms(p.createdAt) > Date.now() - 3600 * 1000).length;
    if (recent >= POSTS_PER_HOUR) throw new HttpError(429, "You have posted a lot in the last hour. Please wait a little before posting again.");
    const post: CommunityPost = { id: newId(), cohortId: cohort.id, authorId: user.id, parentId, text: message, status: needsApproval(user) ? "pending" : "visible", reports: [], createdAt: now() };
    d.posts.push(post);
    audit(user.id, "community.posted", "CommunityPost", post.id, { status: post.status });
    return reply(201, { post: { ...postOut(user.id)(post), replies: [] } });
  });

  server.post("/learn/:cohortId/community/:postId/report", (req) => {
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim() : "";
    if (reason.length < 3) throw new HttpError(400, "Say what is wrong with this post");
    const user = requireUser();
    const cohort = communityCohort(user, req.params.cohortId);
    const post = found(db().posts.find((p) => p.id === req.params.postId && p.cohortId === cohort.id && p.status === "visible"), "Post not found");
    if (post.authorId === user.id) throw new HttpError(400, "You cannot report your own post");
    if (!post.reports.some((r) => r.by === user.id)) {
      post.reports.push({ by: user.id, reason: reason.slice(0, 500), at: now() });
      audit(user.id, "community.reported", "CommunityPost", post.id);
      const counted = new Set(post.reports.filter((r) => !post.restoredAt || ms(r.at) > ms(post.restoredAt)).map((r) => r.by));
      if (counted.size >= REPORTS_TO_HIDE) {
        Object.assign(post, { status: "hidden", hiddenBy: null, hiddenReason: `Hidden automatically after ${REPORTS_TO_HIDE} reports` });
        audit(undefined, "community.auto_hidden", "CommunityPost", post.id, { reports: counted.size });
      }
    }
    return { ok: true };
  });

  const moderators = () => requireRole("admin", "manager", "facilitator", "safeguarding");

  server.get("/teach/cohorts/:id/community", (req) => {
    const user = moderators();
    const cohort = staffCohort(user, req.params.id);
    const posts = db().posts.filter((p) => p.cohortId === cohort.id);
    const shape = (p: CommunityPost) => ({
      ...postOut(user.id)(p), authorId: p.authorId, hiddenReason: p.hiddenReason ?? null,
      reports: p.reports.map((r) => { const by = userById(r.by); return { by: by ? `${by.firstName} ${by.lastName}` : "Account not found", reason: r.reason, at: r.at }; }),
    });
    return { communityEnabled: cohort.communityEnabled, posts: threads(posts, shape) };
  });

  server.post("/teach/community/:postId/moderate", (req) => {
    const action = req.body.action;
    if (!["approve", "hide", "restore"].includes(action)) throw new HttpError(400, "Choose approve, hide or restore");
    const reason = typeof req.body.reason === "string" ? req.body.reason.trim().slice(0, 500) : undefined;
    const user = moderators();
    const post = found(db().posts.find((p) => p.id === req.params.postId), "Post not found");
    staffCohort(user, post.cohortId);
    const from = ({ approve: ["pending"], hide: ["visible", "pending"], restore: ["hidden"] } as Record<string, string[]>)[action];
    if (!from.includes(post.status)) throw new HttpError(409, `A ${post.status} post cannot be changed that way`);
    if (action === "hide" && !(reason && reason.length >= 3)) throw new HttpError(400, "Give a reason for hiding this post");
    if (action === "hide") Object.assign(post, { status: "hidden", hiddenBy: user.id, hiddenReason: reason });
    else Object.assign(post, { status: "visible", hiddenBy: null, hiddenReason: null, ...(action === "restore" ? { restoredAt: now() } : {}) });
    audit(user.id, `community.${action}`, "CommunityPost", post.id, reason ? { reason } : undefined);
    return { ok: true, status: post.status };
  });
}
