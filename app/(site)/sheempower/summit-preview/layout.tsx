import type { Metadata } from "next";

// Internal concept preview: reachable by link, but kept out of search results.
export const metadata: Metadata = {
  title: "SHE Empower Summit (concept preview)",
  robots: { index: false, follow: false, nocache: true },
};

export default function SummitPreviewLayout({ children }: { children: React.ReactNode }) {
  return children;
}
