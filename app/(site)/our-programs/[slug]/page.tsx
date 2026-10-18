import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProgramPageView from "@/components/programPage/ProgramPageView";
import { PROGRAM_PAGES, getProgramPage } from "@/lib/programPages";

type Params = { slug: string };

export function generateStaticParams() {
  return PROGRAM_PAGES.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getProgramPage(slug);
  if (!page) return {};
  return {
    title: `${page.title} | ROTAGI`,
    description: page.intro?.[0] ?? page.subtitle,
    // Kept out of search results until the org approves the pages. Remove this
    // line (and add the pages back to app/sitemap.ts) when they go public.
    robots: { index: false, follow: false },
  };
}

export default async function ProgramPageRoute({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const page = getProgramPage(slug);
  if (!page) notFound();
  return <ProgramPageView page={page} />;
}
