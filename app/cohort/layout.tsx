import type { Metadata } from "next";
import Shell from "@/components/cohort/Shell";

// SHE Tech Skills, ROTAGI Academy's instructor-led cohort portal, served inside rotagif.com under /cohort.
// Its pages talk to the cohort API through /cohort-api (see next.config.ts), so its sign-in cookie stays first-party.
export const metadata: Metadata = {
  title: "SHE Tech Skills · ROTAGI Academy",
  description: "Instructor-led AI and technology training for African girls and young women, from Reaching Out to African Girls Initiative",
};

export default function CohortLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
