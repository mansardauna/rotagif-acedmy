import Link from "@/components/cohort/Link";

// Page heading in the cohort portal: a small kicker (or breadcrumb) above a large title, centred with the page.
export default function PageHead({ title, kicker, crumbs, note, children }: { title: string; kicker?: string; crumbs?: { href: string; label: string }[]; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="page page-head !pb-0">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {crumbs ? (
            <nav aria-label="Breadcrumb" className="kicker mb-2 flex flex-wrap gap-2">
              {crumbs.map((c) => <span key={c.href} className="flex gap-2"><Link href={c.href} className="hover:underline">{c.label}</Link><span aria-hidden="true">/</span></span>)}
            </nav>
          ) : kicker !== "" && <p className="kicker mb-2">{kicker ?? title}</p>}
          <h1 className="title break-words">{title}</h1>
          {note && <div className="mt-1.5 max-w-2xl text-sm">{note}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}
