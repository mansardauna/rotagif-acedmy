import type { Metadata } from "next";
import Shell from "@/components/cohort/Shell";

// ROTAGI Cohorts, the live training cohort portal, served inside rotagif.com under /cohort.
// Its pages talk to the cohort API through /cohort-api (see next.config.ts), so its sign-in cookie stays first-party.
export const metadata: Metadata = {
  title: "ROTAGI Cohorts",
  description: "Live training cohorts from Reaching Out To African Girls Initiative",
};

export default function CohortLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
