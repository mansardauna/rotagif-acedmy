"use client";
import { useEffect, useRef } from "react";
import Link from "./Link";
import Icon from "./Icon";
import { WelcomePlayer } from "@/components/lms/WelcomeVideo";
import { COHORT_VIDEO } from "./tour";

export type ReadyStep = { key: string; label: string; done: boolean; href?: string };

// The "get ready" checklist as a modal: a sheet from the bottom on phones, a centred card on larger screens.
// It opens by itself on the overview until every step is done (once per browser session), and from the
// "Get ready" card at any time.
export default function GetReady({ cohort, steps, open, onClose }: { cohort: string; steps: ReadyStep[]; open: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    box.current?.focus();
    // No page scrolling behind the modal.
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = before; };
  }, [open, onClose]);
  if (!open) return null;
  const done = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return (
    <div data-cohort-modal className="fixed inset-0 z-[60] flex items-end justify-center bg-plum/45 sm:items-center sm:p-6" onClick={onClose}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="ready-title" onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl bg-white shadow-[0_24px_60px_-12px_rgb(16_24_40/0.45)] outline-none sm:max-w-xl sm:rounded-2xl">
        <span className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line sm:hidden" aria-hidden="true" />
        <div className="flex items-start justify-between gap-4 px-5 pt-4 sm:px-7 sm:pt-6">
          <div>
            <p className="kicker">{cohort}</p>
            <h2 id="ready-title" className="mt-1.5 text-2xl leading-tight">Get ready</h2>
            <p className="mt-1 text-sm">{done === steps.length ? "All done. You are ready for your first session." : `${done} of ${steps.length} done. A few minutes now saves you trouble later.`}</p>
          </div>
          <button type="button" className="side-btn -mr-2 shrink-0" aria-label="Close" onClick={onClose}><Icon name="close" size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 pb-5 pt-4 sm:px-7 sm:pb-7">
          <div className="h-2 rounded-full bg-pale" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} aria-label="Steps done">
            <div className="h-2 rounded-full bg-brand transition-all" style={{ width: `${(done / Math.max(1, steps.length)) * 100}%` }} />
          </div>
          <ol className="mt-5 grid gap-2">
            {steps.map((s, n) => {
              const row = (
                <>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${s.done ? "bg-brand text-white" : "border-2 border-plum/20 text-plum"}`}>{s.done ? <Icon name="check" size={15} /> : n + 1}</span>
                  <span className={`flex-1 ${s.done ? "text-ink/60 line-through" : "font-medium text-plum"}`}>{s.label}</span>
                  {!s.done && s.href && <span className="text-brand-dark" aria-hidden="true">→</span>}
                </>
              );
              return (
                <li key={s.key}>
                  {!s.done && s.href
                    ? <Link href={s.href} onClick={onClose} className={`flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2 hover:border-brand/40 hover:bg-blush ${s === next ? "border-brand/40 bg-blush" : "border-line"}`}>{row}</Link>
                    : <div className="flex min-h-12 items-center gap-3 rounded-xl border border-line px-3 py-2">{row}</div>}
                </li>
              );
            })}
          </ol>
          <details className="mt-5 rounded-xl border border-line">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 text-sm font-semibold text-plum"><Icon name="play" size={16} />Watch how the cohort portal works (2½ minutes)</summary>
            <div className="px-3 pb-3"><WelcomePlayer video={COHORT_VIDEO} /></div>
          </details>
          <div className="mt-5 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" onClick={onClose} className="btn-quiet sm:!border-0 sm:!bg-transparent sm:!px-0 sm:text-ink/70">I&apos;ll do this later</button>
            {next?.href ? <Link href={next.href} onClick={onClose} className="btn text-center">Next: {next.label} →</Link> : <button type="button" onClick={onClose} className="btn">Done</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
