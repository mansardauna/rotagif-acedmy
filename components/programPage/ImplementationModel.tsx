import { BookOpenCheck, ChartColumn, GraduationCap, Handshake, School, UserPlus, type LucideIcon } from "lucide-react";
import type { ModelIcon, ProgramPage } from "@/lib/programPages";
import Reveal from "./Reveal";

const ICONS: Record<ModelIcon, LucideIcon> = {
  recruit: UserPlus,
  train: GraduationCap,
  curriculum: BookOpenCheck,
  partner: Handshake,
  deliver: School,
  monitor: ChartColumn,
};

type Step = NonNullable<ProgramPage["model"]>["steps"][number];

function StepCard({ step }: { step: Step }) {
  const Icon = ICONS[step.icon];
  return (
    <li className="flex w-full items-center gap-5 rounded-[28px] bg-white p-6 shadow-[2px_5px_12px_rgba(0,0,0,0.22)] md:w-[22rem] md:shrink-0 lg:w-[24rem]">
      <Reveal variant="wipe" className="shrink-0">
        <Icon className="h-14 w-14 text-[#41122B]" strokeWidth={1.25} aria-hidden="true" />
      </Reveal>
      <div>
        <h3 className="font-cal-sans text-base font-normal normal-case leading-snug text-gray-900">{step.title}</h3>
        <p className="mt-2 text-sm leading-snug text-gray-700">{step.body}</p>
      </div>
    </li>
  );
}

/**
 * Six steps in three rows of two, each row nudged sideways, joined by a dotted
 * line that snakes from one card to the next (stacked plainly on phones).
 */
export default function ImplementationModel({ model }: { model: NonNullable<ProgramPage["model"]> }) {
  const rows: Step[][] = [];
  for (let i = 0; i < model.steps.length; i += 2) rows.push(model.steps.slice(i, i + 2));

  return (
    <>
      {/* Phones and tablets: a simple stack */}
      <ol className="mt-12 space-y-5 md:hidden">
        {model.steps.map((s) => (
          <StepCard key={s.title} step={s} />
        ))}
      </ol>

      {/* Desktop: the snaking layout */}
      <div className="mt-14 hidden md:block">
        <div className="mx-auto max-w-4xl">
          {rows.map((row, r) => {
            const shifted = r % 2 === 1;
            const last = r === rows.length - 1;
            return (
              <div key={r} className={`relative flex items-center ${shifted ? "ml-24" : "mr-24"} ${last ? "" : "mb-10"}`}>
                <ol className="flex w-full items-center justify-center">
                  <StepCard step={row[0]} />
                  <li className="mx-0 h-0 min-w-8 flex-1 list-none border-t-2 border-dotted border-[#41122B]/60" aria-hidden="true" />
                  {row[1] && <StepCard step={row[1]} />}
                </ol>
                {/* The dotted line drops down at the right edge after rows 1 and 3, and at the left edge after row 2 */}
                {!last && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-1/2 h-[calc(100%+2.5rem)] w-[8.5rem] border-y-2 border-dotted border-[#41122B]/60 ${
                      shifted ? "-left-[8.5rem] border-l-2" : "-right-[8.5rem] border-r-2"
                    }`}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
