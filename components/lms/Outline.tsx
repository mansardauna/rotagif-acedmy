"use client";
import Link from "@/components/lms/Link";
import Icon from "./Icon";
import Progress from "./Progress";

export type OutlineLesson = { id: string; title: string; module: string; completed: boolean; locked: boolean };

// A course drawn as a route, grouped by module. Used on the course page and beside each lesson.
export default function Outline({ lessons, currentId }: { lessons: OutlineLesson[]; currentId?: string }) {
  const modules = [...new Set(lessons.map((l) => l.module))];
  return (
    <div className="grid gap-5">
      <Progress done={lessons.filter((l) => l.completed).length} total={lessons.length} />
      {modules.map((m) => (
        <section key={m}>
          <h3 className="kicker">{m}</h3>
          <ol className="route">
            {lessons.map((l, i) => {
              if (l.module !== m) return null;
              const state = l.completed ? "done" : l.locked ? "locked" : "open";
              return (
                <li key={l.id} className="stop">
                  <span className="knot" data-state={state} aria-hidden="true">{l.completed ? <Icon name="check" /> : l.locked ? <Icon name="lock" /> : i + 1}</span>
                  {l.locked ? <span className="break-words text-sm text-ink/70">{l.title}</span> : (
                    <Link href={`/lessons/${l.id}`} aria-current={l.id === currentId ? "page" : undefined} className="break-words text-sm font-medium text-plum hover:text-brand-dark aria-[current=page]:font-semibold aria-[current=page]:text-brand-dark">{l.title}</Link>
                  )}
                  <span className="text-xs text-ink/70">{l.completed ? "Done" : l.locked ? "Locked" : l.id === currentId ? "Now" : ""}</span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
