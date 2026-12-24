// The curriculum content register and platform settings (routes/register.js and routes/settings.js).
import { HttpError, newId, now, reply, type createRouter } from "../core";
import { audit, bad, db, fullName, oid, requireRole, text, userById, YOUTUBE, type Asset } from "./db";

type Router = ReturnType<typeof createRouter>;
const STALE = "Someone else changed this entry since you opened it. Reload to see their changes.";

export const videoApproved = (youtubeId: string | null | undefined) =>
  !youtubeId || db().assets.some((a) => a.kind === "video" && a.youtubeId === youtubeId && a.status === "approved");

// Lessons that show a video: in their working draft, or in the version learners currently see.
function usage(youtubeId?: string) {
  if (!youtubeId) return [];
  const d = db();
  const found: { lessonId: string; title: string; course: string | null; live: boolean }[] = [];
  const add = (lessonId: string, title: string, courseId: string, live: boolean) => {
    const seen = found.find((u) => u.lessonId === lessonId);
    if (seen) seen.live ||= live;
    else found.push({ lessonId, title, course: d.courses.find((c) => c.id === courseId)?.title ?? null, live });
  };
  for (const l of d.lessons.filter((x) => !x.archived)) {
    const v = d.versions.find((x) => x.lessonId === l.id && x.version === l.publishedVersion);
    if (v?.content.youtubeId === youtubeId) add(l.id, v.content.title, l.courseId, true);
  }
  for (const l of d.lessons.filter((x) => !x.archived && x.draft.youtubeId === youtubeId)) add(l.id, l.draft.title, l.courseId, false);
  return found;
}

const row = (a: Asset) => {
  const used = usage(a.youtubeId);
  return {
    id: a.id, kind: a.kind, title: a.title, programme: a.programme, youtubeId: a.youtubeId || null, visibility: a.visibility, captions: a.captions,
    transcriptReady: a.transcriptReady, status: a.status, revision: a.revision, updatedAt: a.updatedAt, usedIn: used.length, liveIn: used.filter((u) => u.live).length,
  };
};

function entry(body: Record<string, unknown>) {
  const kind = body.kind as Asset["kind"];
  if (!["video", "guide", "file"].includes(kind)) bad("Choose what kind of material this is");
  const youtubeId = body.youtubeId ? String(body.youtubeId) : null;
  if (youtubeId && !YOUTUBE.test(youtubeId)) bad("Use the 11-character YouTube video ID");
  const visibility = (body.visibility ?? "not_applicable") as Asset["visibility"];
  if (!["public", "unlisted", "private", "not_applicable"].includes(visibility)) bad("Check the form");
  const fields = {
    kind, title: text(body.title, "Give it a title", 2, 200), programme: typeof body.programme === "string" ? body.programme.trim().slice(0, 100) : "",
    youtubeId: youtubeId ?? undefined, visibility, captions: Boolean(body.captions), transcriptReady: Boolean(body.transcriptReady),
    sourceLocation: text(body.sourceLocation, "Say where the original is kept, outside YouTube", 2, 500),
    owner: text(body.owner, "Say who controls it", 2, 200), rights: text(body.rights, "Say who owns it or what permission ROTAGI has", 2, 500),
    notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 2000) : "",
  };
  if ((kind === "video") !== Boolean(youtubeId)) bad("A video needs its YouTube ID, and only videos have one");
  if (kind === "video" && visibility === "not_applicable") bad("Say whether the video is public, unlisted or private");
  return fields;
}

function findAsset(id: string) {
  const asset = db().assets.find((a) => a.id === oid(id, "Register entry not found"));
  if (!asset) throw new HttpError(404, "Register entry not found");
  return asset;
}
const noDuplicate = (youtubeId: string | undefined, except?: string) => {
  if (youtubeId && db().assets.some((a) => a.youtubeId === youtubeId && a.id !== except)) throw new HttpError(409, "That video is already in the register");
};

export function registerRoutes(r: Router) {
  r.get("/register", ({ query }) => {
    requireRole("author", "publisher", "admin");
    const status = query.get("status") || "all";
    const kind = query.get("kind") || "all";
    const q = (query.get("q") || "").trim().toLowerCase();
    const order = { approved: 0, proposed: 1, retired: 2 };
    const assets = db().assets
      .filter((a) => (status === "all" || a.status === status) && (kind === "all" || a.kind === kind))
      .filter((a) => !q || [a.title, a.programme, a.youtubeId ?? ""].some((f) => f.toLowerCase().includes(q)))
      .sort((a, b) => order[a.status] - order[b.status] || a.title.localeCompare(b.title));
    return { entries: assets.map(row) };
  });

  r.get("/register/video/:youtubeId", ({ params }) => {
    requireRole("author", "publisher", "admin");
    const asset = db().assets.find((a) => a.youtubeId === params.youtubeId);
    return { entry: asset ? { id: asset.id, title: asset.title, status: asset.status } : null };
  });

  r.get("/register/:id", ({ params }) => {
    const u = requireRole("author", "publisher", "admin");
    const asset = findAsset(params.id);
    return {
      entry: { ...row(asset), sourceLocation: asset.sourceLocation, owner: asset.owner, rights: asset.rights, notes: asset.notes, createdBy: fullName(userById(asset.createdBy)), mine: asset.createdBy === u.id },
      usedIn: usage(asset.youtubeId),
      history: asset.history.map((h) => ({ type: h.type, note: h.note || null, by: fullName(userById(h.by)), at: h.at })).reverse(),
      canReview: u.roles.includes("publisher") && asset.createdBy !== u.id,
    };
  });

  r.post("/register", ({ body }) => {
    const u = requireRole("author", "publisher", "admin");
    const fields = entry(body);
    noDuplicate(fields.youtubeId);
    const asset: Asset = { id: newId(), ...fields, status: "proposed", createdBy: u.id, revision: 0, history: [{ type: "proposed", by: u.id, at: now() }], updatedAt: now() };
    db().assets.push(asset);
    audit(u.id, "register.proposed", "ContentAsset", asset.id);
    return reply(201, { id: asset.id });
  });

  r.put("/register/:id", ({ params, body }) => {
    const u = requireRole("author", "publisher", "admin");
    const { revision, ...rest } = body;
    if (!Number.isInteger(revision)) bad("Reload the page and try again");
    const fields = entry(rest);
    const asset = findAsset(params.id);
    if (asset.status === "retired") throw new HttpError(409, "Reopen this entry before changing it");
    if (asset.revision !== revision) throw new HttpError(409, STALE);
    noDuplicate(fields.youtubeId, asset.id);
    const reapprove = asset.status === "approved";
    Object.assign(asset, fields, { status: "proposed", revision: asset.revision + 1, updatedAt: now() });
    if (!fields.youtubeId) delete asset.youtubeId;
    asset.history.push({ type: "edited", note: reapprove ? "Changed after approval, so it needs approving again" : undefined, by: u.id, at: now() });
    audit(u.id, "register.edited", "ContentAsset", asset.id, { reapprove });
    return { revision: asset.revision, status: asset.status };
  });

  function review(id: string, revision: unknown, from: Asset["status"][], to: Asset["status"], type: string, note?: string) {
    const u = requireRole("publisher");
    if (!Number.isInteger(revision)) bad("Reload the page and try again");
    const asset = findAsset(id);
    if (asset.createdBy === u.id) throw new HttpError(403, "Someone else has to review an entry you recorded");
    if (!from.includes(asset.status)) throw new HttpError(409, `This entry is ${asset.status}`);
    if (type === "approved" && asset.kind === "video" && !asset.captions && !asset.transcriptReady) throw new HttpError(409, "A video needs captions or a transcript before it is approved");
    if (asset.revision !== revision) throw new HttpError(409, STALE);
    Object.assign(asset, { status: to, revision: asset.revision + 1, updatedAt: now() });
    asset.history.push({ type, note, by: u.id, at: now() });
    audit(u.id, `register.${type}`, "ContentAsset", asset.id, note ? { note } : undefined);
    return asset;
  }
  const reason = (v: unknown) => text(v, "Say why", 3, 500);

  r.post("/register/:id/approve", ({ params, body }) => ({ status: review(params.id, body.revision, ["proposed"], "approved", "approved").status }));
  r.post("/register/:id/retire", ({ params, body }) => {
    const asset = review(params.id, body.revision, ["proposed", "approved"], "retired", "retired", reason(body.reason));
    return { status: asset.status, stillLiveIn: usage(asset.youtubeId).filter((x) => x.live).length };
  });
  r.post("/register/:id/reopen", ({ params, body }) => ({ status: review(params.id, body.revision, ["retired"], "proposed", "reopened", reason(body.reason)).status }));

  // ---- Settings ----------------------------------------------------------------------------------------------------
  const welcomeVideo = () => {
    const v = db().settings.welcomeVideo;
    return v?.youtubeId && videoApproved(v.youtubeId) ? { youtubeId: v.youtubeId, title: v.title } : null;
  };
  r.get("/settings", () => ({ welcomeVideo: welcomeVideo() }));
  r.put("/settings/welcome-video", ({ body }) => {
    const u = requireRole("admin");
    const youtubeId = body.youtubeId == null ? null : String(body.youtubeId);
    if (youtubeId && !YOUTUBE.test(youtubeId)) bad("Use the 11-character YouTube video ID");
    if (youtubeId && !db().assets.some((a) => a.kind === "video" && a.youtubeId === youtubeId && a.status === "approved")) {
      throw new HttpError(409, "This video is not approved in the content register. Record it there and have it approved first.");
    }
    const title = (typeof body.title === "string" && body.title.trim().slice(0, 120)) || "Welcome to ROTAGI Academy";
    const value = youtubeId ? { youtubeId, title } : null;
    db().settings.welcomeVideo = value;
    audit(u.id, value ? "settings.welcome_video_set" : "settings.welcome_video_removed", "Setting", "welcomeVideo", value ?? undefined);
    return { welcomeVideo: welcomeVideo() };
  });
}
