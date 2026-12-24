"use client";
import { WelcomePlayer, type WelcomeMedia } from "./WelcomeVideo";
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

// A first-visit spotlight tour. Each step points at an element marked data-tour="…"; a step whose element is not on
// the page (a role without that area, a section not shown yet) is skipped. It runs once per person and role, can be
// replayed from the account menu, and closes with Escape, "Skip tour" or a click outside.

export type TourStep = { target?: string; title: string; body: string; video?: WelcomeMedia };

const PAD = 8;
const seenKey = (who: string) => `rotagi-academy-tour:${who}`;

export const tourSeen = (who: string) => { try { return localStorage.getItem(seenKey(who)) === "done"; } catch { return true; } };
const markSeen = (who: string) => { try { localStorage.setItem(seenKey(who), "done"); } catch { /* private mode */ } };

export default function Tour({ who, steps, open, onClose }: { who: string; steps: TourStep[]; open: boolean; onClose: () => void }) {
  const [shown, setShown] = useState<TourStep[]>([]);
  const [at, setAt] = useState(0);
  const [box, setBox] = useState<DOMRect | null>(null);

  // Keep only the steps that have something to point at (or none: a centred card).
  useEffect(() => {
    if (!open) return;
    const visible = (t?: string) => { if (!t) return true; const el = document.querySelector<HTMLElement>(`[data-tour="${t}"]`); return Boolean(el && el.getClientRects().length); };
    setShown(steps.filter((s) => visible(s.target)));
    setAt(0);
    // Re-run only when the tour opens or its list changes, not on every render of the page around it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, steps.map((s) => s.target ?? s.title).join("|")]);

  const step = shown[at];
  const measure = useCallback(() => {
    if (!step?.target) return setBox(null);
    const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
    if (!el) return setBox(null);
    setBox(el.getBoundingClientRect());
  }, [step]);

  useLayoutEffect(() => {
    if (!open || !step) return;
    const el = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
    el?.scrollIntoView({ block: "center", behavior: "smooth" });
    const t = setTimeout(measure, 350);
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => { clearTimeout(t); window.removeEventListener("resize", measure); window.removeEventListener("scroll", measure, true); };
  }, [open, step, measure]);

  const finish = useCallback(() => { markSeen(who); onClose(); }, [who, onClose]);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setAt((n) => Math.min(n + 1, shown.length - 1));
      if (e.key === "ArrowLeft") setAt((n) => Math.max(n - 1, 0));
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, shown.length, finish]);

  if (!open || !step) return null;
  const last = at === shown.length - 1;

  // Place the card beside the highlighted element: to its right for the side rail, else below or above it.
  const card: React.CSSProperties = { width: step.video ? "min(40rem, calc(100vw - 2rem))" : "min(22rem, calc(100vw - 2rem))", maxHeight: "calc(100dvh - 1.5rem)", overflowY: "auto" };
  const narrow = window.innerWidth < 640;
  if (narrow) {
    // Phones: a full-width sheet at the bottom, or at the top when the highlighted element is in the lower half.
    Object.assign(card, { left: 12, right: 12, width: "auto" });
    if (box && box.top + box.height / 2 > window.innerHeight / 2) card.top = 12; else card.bottom = 12;
  } else if (box) {
    const vw = window.innerWidth, vh = window.innerHeight;
    if (box.right + 380 < vw && box.width < 120) { card.left = box.right + PAD + 12; card.top = Math.min(Math.max(16, box.top - 8), vh - 240); }
    else if (box.bottom + 240 < vh) { card.top = box.bottom + PAD + 12; card.left = Math.min(Math.max(16, box.left), vw - 368); }
    else { card.top = Math.max(16, box.top - PAD - 232); card.left = Math.min(Math.max(16, box.left), vw - 368); }
  } else { card.left = "50%"; card.top = "50%"; card.transform = "translate(-50%, -50%)"; }

  return (
    <div className="fixed inset-0 z-[2147483000] print:hidden" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
      {/* The dim layer, with a hole cut around the element in focus. */}
      <div className="absolute inset-0" onClick={finish} aria-hidden="true">
        {box ? (
          <div className="absolute rounded-xl ring-2 ring-brand transition-all duration-300" style={{ left: box.left - PAD, top: box.top - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2, boxShadow: "0 0 0 9999px rgb(23 19 32 / 0.62)" }} />
        ) : <div className="absolute inset-0 bg-plum/60" />}
      </div>
      <div className="absolute rounded-2xl border border-line bg-white p-5 shadow-[0_24px_60px_-12px_rgb(16_24_40/0.45)]" style={card}>
        <p className="kicker">Step {at + 1} of {shown.length}</p>
        <h2 id="tour-title" className="mt-1.5 text-xl leading-tight">{step.title}</h2>
        <p id="tour-body" className="mt-2 text-[0.88rem] leading-relaxed">{step.body}</p>
        {step.video && <WelcomePlayer video={step.video} className="mt-4" />}
        <div className="mt-4 flex gap-1" aria-hidden="true">
          {shown.map((_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === at ? "w-6 bg-brand" : "w-1.5 bg-pale"}`} />)}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <button type="button" onClick={finish} className="text-[0.82rem] font-medium text-ink/70 hover:text-plum">Skip tour</button>
          <div className="flex gap-2">
            {at > 0 && <button type="button" onClick={() => setAt(at - 1)} className="btn-quiet !min-h-9 !px-4 !text-[0.82rem]">Back</button>}
            <button type="button" autoFocus onClick={() => (last ? finish() : setAt(at + 1))} className="btn !min-h-9 !px-4 !text-[0.82rem]">{last ? "Let’s go" : "Next"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
