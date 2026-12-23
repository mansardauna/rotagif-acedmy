import type { Metadata } from "next";
import Shell from "@/components/lms/Shell";

// ROTAGI Academy, the self-paced LMS, served inside rotagif.com under /academy.
// Its pages talk to the LMS API through /lms-api (see next.config.ts), so its sign-in cookie stays first-party.
export const metadata: Metadata = {
  title: "ROTAGI Academy",
  description: "Self-paced courses from Reaching Out To African Girls Initiative",
};

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <Shell>{children}</Shell>
  );
}
