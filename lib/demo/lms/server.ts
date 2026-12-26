// The academy (LMS) demo server: every endpoint the academy pages call, answered in the browser from demo data.
// See lib/demo/core.ts for how requests reach it. Each route file mirrors one part of the real LMS API.
import { createRouter, createStore } from "../core";
import { bindSource } from "./db";
import { seed } from "./seed";
import { authRoutes } from "./auth";
import { learnRoutes } from "./learn";
import { authorRoutes } from "./author";
import { registerRoutes } from "./register";
import { adminRoutes } from "./admin";
import { concernRoutes } from "./concerns";
import { reportRoutes } from "./reports";

export const store = createStore("lms", 2, seed);
bindSource(() => store.db);

export const server = createRouter();
authRoutes(server);
learnRoutes(server);
authorRoutes(server);
registerRoutes(server);
adminRoutes(server);
concernRoutes(server);
reportRoutes(server);
