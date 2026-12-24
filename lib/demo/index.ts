// Which way the academy and cohort pages get their data: the built-in demo (default in this copy of the site,
// which has no backend) or the real APIs when NEXT_PUBLIC_DATA=live.
export const DEMO_DATA = process.env.NEXT_PUBLIC_DATA !== "live";

type Side = "lms" | "cohort";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// One request to a side's demo server. The demo code loads only when first used, so it never weighs on a live build.
export async function demoRequest(side: Side, path: string, method: string, body: unknown) {
  const mod = side === "lms" ? await import("./lms/server") : await import("./cohort/server");
  await sleep(120 + Math.random() * 180); // a little network-like delay, so loading states still show
  const res = await mod.server.handle(method, path, body);
  if (res.status < 400) mod.store.save();
  return res;
}

// For links the pages open directly (a calendar file, a CSV export, an uploaded file): makes the file in the browser.
export async function demoDownload(side: Side, path: string, method = "GET", body?: unknown) {
  const { saveFile } = await import("./core");
  const res = await demoRequest(side, path, method, body);
  if (res.file) saveFile(res.file);
  else if (res.status >= 400) alert((res.body as { message?: string }).message ?? "The demo could not make this file.");
}

// Starts a side's demo again from its first data (used by "Reset demo data").
export async function resetDemo(side: Side) {
  const mod = side === "lms" ? await import("./lms/server") : await import("./cohort/server");
  mod.store.reset();
}
