import Link from "@/components/lms/Link";

export default function PageHead({ title, crumbs, note, children }: { title: string; crumbs?: { href: string; label: string }[]; note?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="bg-white">
      <div className="page flex flex-wrap items-end justify-between gap-4 !pb-2 !pt-8 sm:!pt-10">
        <div className="min-w-0">
          {crumbs && (
            <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap gap-2 text-[0.8rem]">
              {crumbs.map((c) => <span key={c.href} className="flex gap-2"><Link href={c.href} className="font-medium text-ink/75 hover:text-brand-dark">{c.label}</Link><span aria-hidden="true" className="text-ink/40">/</span></span>)}
            </nav>
          )}
          <h1 className="title break-words">{title}</h1>
          {note && <div className="mt-2 max-w-3xl text-[0.95rem] text-ink">{note}</div>}
        </div>
        {children}
      </div>
    </header>
  );
}
