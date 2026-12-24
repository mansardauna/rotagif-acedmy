// Demo sign-in for testers: a panel on the sign-in pages that lists the seeded test accounts and signs in with one
// click. It is on under `next dev`, and on any build made with NEXT_PUBLIC_DEMO_LOGINS=on (a test or staging
// deployment). Never turn it on for the live site: the demo password is then readable by anyone who opens the page.
// The passwords come from the deployment's environment, never from this repository.
const ON = process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEMO_LOGINS === "on";

export const LMS_DEMO_PASSWORD = ON ? process.env.NEXT_PUBLIC_LMS_DEV_PASSWORD ?? "" : "";
export const COHORT_DEMO_PASSWORD = ON ? process.env.NEXT_PUBLIC_COHORT_DEV_PASSWORD ?? "" : "";

// The website admin used by "Earlier cohort portals" (the main rotagif.com API), when that API has one.
export const SITE_DEMO_ADMIN = process.env.NEXT_PUBLIC_DEMO_SITE_ADMIN ?? "testadmin@example.test";
