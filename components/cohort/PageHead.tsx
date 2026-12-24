import Link from "@/components/cohort/Link";

export default function PageHead({ title, crumbs, note, children }: { title: string; crumbs?: { href: string; label: string }[]; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="border-b border-plum/10 bg-white">
      <div className="page flex flex-wrap items-end justify-between gap-4 py-5">
        <div className="min-w-0">
          {crumbs && (
            <nav aria-label="Breadcrumb" className="mb-1 flex flex-wrap gap-2 text-sm">
              {crumbs.map((c) => <span key={c.href} className="flex gap-2"><Link href={c.href} className="font-semibold text-brand-dark hover:underline">{c.label}</Link><span aria-hidden="true">/</span></span>)}
            </nav>
          )}
          <h1 className="title break-words">{title}</h1>
          {note && <div className="mt-1 text-sm">{note}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}
