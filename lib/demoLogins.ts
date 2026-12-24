// Demo sign-in for testers: a panel on the sign-in pages that lists the test accounts and signs in with one click.
// - With the built-in demo data (the default in this copy of the site, see lib/demo), it is always on: the accounts
//   only exist in the tester's browser, so their shared password is no secret.
// - With the real APIs (NEXT_PUBLIC_DATA=live) it shows under `next dev`, or on a test deployment built with
//   NEXT_PUBLIC_DEMO_LOGINS=on, using the passwords from the deployment's settings. Never turn that on for a live site.
import { DEMO_DATA } from "@/lib/demo";
import { DEMO_PASSWORD } from "@/lib/demo/core";

const ON = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEMO_LOGINS === "on";

export const LMS_DEMO_PASSWORD = DEMO_DATA ? DEMO_PASSWORD : ON ? process.env.NEXT_PUBLIC_LMS_DEV_PASSWORD ?? "" : "";
export const COHORT_DEMO_PASSWORD = DEMO_DATA ? DEMO_PASSWORD : ON ? process.env.NEXT_PUBLIC_COHORT_DEV_PASSWORD ?? "" : "";

// The website admin used by "Earlier cohort portals" (the main rotagif.com API), when that API has one.
export const SITE_DEMO_ADMIN = process.env.NEXT_PUBLIC_DEMO_SITE_ADMIN ?? "testadmin@example.test";
