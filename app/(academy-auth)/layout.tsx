import type { Metadata } from "next";

// rotagif.com's /login and /signup are ROTAGI Academy's sign-in pages, in the academy's own design.
export const metadata: Metadata = {
  title: "Sign in · ROTAGI Academy",
  description: "Sign in or create your learner account for ROTAGI Academy",
};

export default function AcademyAuthLayout({ children }: { children: React.ReactNode }) {
  return <main id="main" className="lms flex min-h-screen flex-col bg-white">{children}</main>;
}
