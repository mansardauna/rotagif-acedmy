import type { Metadata } from "next";
import { headers } from "next/headers";
import ProjectView from "./ProjectView";
import { DEMO_DATA } from "@/lib/demo";

type PublicProject = { title: string; displayName: string; problem: string; programme: string; imageUrls: string[] };

// Link previews (Open Graph and Twitter cards) are built on the server from the approved public copy only:
// never a Drive link, email or account detail.
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const fallback: Metadata = { title: "Showcase · ROTAGI Cohorts" };
  // The built-in demo data lives in the visitor's browser, so there is no API to ask on the server.
  if (DEMO_DATA) return fallback;
  try {
    const api = (process.env.COHORT_API_URL || "http://127.0.0.1:4200").replace(/\/+$/, "");
    const res = await fetch(`${api}/api/showcase/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (!res.ok) return fallback;
    const p = ((await res.json()) as { project: PublicProject }).project;
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    const proto = h.get("x-forwarded-proto") ?? "https";
    const title = `${p.title} by ${p.displayName}`;
    const description = p.problem.length > 160 ? `${p.problem.slice(0, 157)}...` : p.problem;
    const images = p.imageUrls.slice(0, 1);
    return {
      ...(host && { metadataBase: new URL(`${proto}://${host}`) }),
      title: `${title} · ROTAGI Cohorts`,
      description,
      openGraph: { type: "article", siteName: "ROTAGI Cohorts", title, description, url: `/cohort/showcase/${slug}`, images },
      twitter: { card: images.length ? "summary_large_image" : "summary", title, description, images },
    };
  } catch {
    return fallback;
  }
}

export default async function Project({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ProjectView slug={slug} />;
}
