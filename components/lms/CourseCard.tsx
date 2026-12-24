import Link from "@/components/lms/Link";
import CourseArt from "./CourseArt";
import Icon, { type IconName } from "./Icon";

// The course card used across the app: illustration, level chip, title, summary, then a footer with details and one action.
export default function CourseCard({ seed, chip, title, text, meta, href, action, children }: {
  seed: string; chip: string; title: string; text?: string; meta: [IconName, string][]; href: string; action: string; children?: React.ReactNode;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition-shadow hover:shadow-[0_10px_30px_-16px_rgb(16_24_40/0.25)]">
      <CourseArt seed={seed} className="h-52" />
      <div className="flex flex-1 flex-col px-4 pb-4 pt-5">
        <span className="chip self-start">{chip}</span>
        <h3 className="mt-3 font-sans text-[0.95rem] font-semibold leading-snug"><Link href={href} className="hover:text-brand-dark">{title}</Link></h3>
        {text && <p className="mt-1.5 line-clamp-3 text-[0.82rem] leading-relaxed text-ink/90">{text}</p>}
        {children && <div className="mt-auto pt-4">{children}</div>}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
        <span className="flex flex-wrap gap-x-4 gap-y-1">{meta.map(([icon, label]) => <span key={label} className="meta"><Icon name={icon} size={15} />{label}</span>)}</span>
        <Link href={href} className="btn !min-h-8 shrink-0 !px-3.5 !text-[0.8rem]" aria-label={`${action}: ${title}`}>{action} <Icon name="arrow" size={15} /></Link>
      </div>
    </article>
  );
}
