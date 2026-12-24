// The cohort portal's demo server: answers the portal's requests in the browser, as the real API
// (rotagi-cohort-portal/server) would, from data kept in the tester's own browser. See ../core.ts.
//
// Demo accounts (password: the shared demo password): testlearner (Amina Bello, a participant in Product Design,
// Cohort 1), testadmin, testmanager, testfacilitator (Ngozi Okafor), testeditor, testviewer, testsafeguard, testfinance.
// Links that would be emailed use fixed demo tokens: /cohort/application/demo-offer (an offer to pay),
// demo-waiver, demo-child, demo-accepted, demo-new; /cohort/consent/demo-guardian (a parent's consent request);
// /cohort/activate/demo-activate (a confirmed place, ready for its account); /cohort/consent/withdraw/demo-withdraw.
// A place confirmed during the demo gets an activation link at /cohort/activate/<reference in lower case>-activate.
// The certificate check at /cohort/verify/7F3A9C2E5B1D shows a real-looking certificate.
import { createRouter } from "../core";
import { adminRoutes } from "./admin";
import { authRoutes } from "./auth";
import { communityRoutes } from "./community";
import { concernRoutes } from "./concerns";
import { contentRoutes } from "./content";
import { financeRoutes } from "./finance";
import { learnRoutes } from "./learn";
import { manageRoutes } from "./manage";
import { projectRoutes } from "./projects";
import { publicRoutes } from "./public";
import { keepFresh, store } from "./store";
import { teachRoutes } from "./teach";

export { store };

const router = createRouter();
for (const add of [authRoutes, publicRoutes, learnRoutes, projectRoutes, communityRoutes, teachRoutes, manageRoutes, contentRoutes, financeRoutes, concernRoutes, adminRoutes]) add(router);

export const server = {
  ...router,
  handle(method: string, url: string, body: unknown) {
    keepFresh();
    return router.handle(method, url, body);
  },
};
