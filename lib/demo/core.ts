// The in-browser demo server. This copy of the site has no backend: the academy and the cohort portal send their
// requests here instead (see lib/lms/api.ts and lib/cohort/api.ts), and each side keeps its data in the tester's own
// browser (localStorage), so testers can click through every role and their changes stay until they reset the demo.
//
// Handlers are written like small Express routes: router.get("/courses/:id", (req) => ({ ... })).
// Return the JSON body (status 200), or reply(status, body), or download(name, type, text) for a file.
// Throw new HttpError(status, message) for errors, exactly as the real API would answer.

export const DEMO_PASSWORD = "rotagi-demo";

export class HttpError extends Error {
  constructor(public status: number, message: string, public body: Record<string, unknown> = {}) { super(message); }
}

export type Req = {
  method: string;
  path: string;
  params: Record<string, string>;
  query: URLSearchParams;
  body: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- request bodies are free-form JSON
};

export type Reply = { status: number; body: unknown };
export type Download = { download: { name: string; type: string; text: string } };
type Result = unknown | Reply | Download;
type Handler = (req: Req) => Result | Promise<Result>;

export const reply = (status: number, body: unknown = {}): Reply & { __reply: true } => ({ status, body, __reply: true });
export const download = (name: string, type: string, text: string): Download => ({ download: { name, type, text } });

export function createRouter() {
  const routes: { method: string; parts: string[]; handler: Handler }[] = [];
  const add = (method: string) => (pattern: string, handler: Handler) => { routes.push({ method, parts: pattern.split("/").filter(Boolean), handler }); };
  function match(method: string, path: string) {
    const parts = path.split("/").filter(Boolean).map(decodeURIComponent);
    for (const r of routes) {
      if (r.method !== method || r.parts.length !== parts.length) continue;
      const params: Record<string, string> = {};
      if (r.parts.every((p, i) => (p.startsWith(":") ? ((params[p.slice(1)] = parts[i]), true) : p === parts[i]))) return { route: r, params };
    }
    return null;
  }
  return {
    get: add("GET"), post: add("POST"), put: add("PUT"), patch: add("PATCH"), delete: add("DELETE"),
    async handle(method: string, url: string, body: unknown): Promise<{ status: number; body: unknown; file?: Download["download"] }> {
      const [path, qs = ""] = url.split("?");
      const found = match(method.toUpperCase(), path);
      if (!found) return { status: 404, body: { message: `The demo has no ${method} ${path}` } };
      try {
        const out = await found.route.handler({ method, path, params: found.params, query: new URLSearchParams(qs), body: (body ?? {}) as Req["body"] });
        if (out && typeof out === "object" && "__reply" in out) { const r = out as unknown as Reply; return { status: r.status, body: r.body }; }
        if (out && typeof out === "object" && "download" in out) return { status: 200, body: {}, file: (out as unknown as Download).download };
        return { status: 200, body: out ?? {} };
      } catch (e) {
        if (e instanceof HttpError) return { status: e.status, body: { message: e.message, ...e.body } };
        console.error("Demo server error", method, path, e);
        return { status: 500, body: { message: "Something went wrong in the demo." } };
      }
    },
  };
}

// A side's data, kept in localStorage under its own key. seed() builds the starting data; bump `version` when the
// seed changes shape so testers' browsers start again from the new seed.
export function createStore<T extends object>(key: string, version: number, seed: () => T) {
  let data: T | null = null;
  const storageKey = `rotagi-demo:${key}:v${version}`;
  function load(): T {
    if (data) return data;
    try {
      const raw = typeof localStorage !== "undefined" ? localStorage.getItem(storageKey) : null;
      data = raw ? (JSON.parse(raw) as T) : seed();
    } catch { data = seed(); }
    return data;
  }
  return {
    get db(): T { return load(); },
    save() { try { localStorage.setItem(storageKey, JSON.stringify(load())); } catch { /* storage full or private mode */ } },
    reset() { data = seed(); try { localStorage.removeItem(storageKey); } catch { /* ignore */ } },
  };
}

// Small helpers shared by both sides.
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");
export const now = () => new Date().toISOString();
export const daysFromNow = (d: number, hour = 17) => { const t = new Date(); t.setDate(t.getDate() + d); t.setHours(hour, 0, 0, 0); return t.toISOString(); };
export const required = <V,>(v: V | undefined | null, message = "Not found", status = 404): V => { if (v === undefined || v === null) throw new HttpError(status, message); return v; };

// Saves a file the demo made (a calendar, a CSV export) in the browser.
export function saveFile(file: Download["download"]) {
  const url = URL.createObjectURL(new Blob([file.text], { type: file.type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: file.name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
