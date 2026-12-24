"use client";
import Link from "@/components/lms/Link";
import { useState } from "react";
import { useApi } from "@/lib/lms/api";
import { type Account, AccountPill, ChildPill } from "@/lib/lms/accounts";
import { day } from "@/lib/lms/progress-view";
import { useAction } from "@/lib/lms/studio";
import { Field, Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";

type Person = Account & { birthDate: string | null; enrolments: number };
type Joined = { moved: Record<string, number>; combined: Record<string, number> };

const summary = (r: Joined) =>
  `Moved ${r.moved.enrolments} course${r.moved.enrolments === 1 ? "" : "s"}, ${r.moved.progress} lesson record${r.moved.progress === 1 ? "" : "s"} and ${r.moved.certificates} certificate${r.moved.certificates === 1 ? "" : "s"}. ${r.combined.enrolments} shared course${r.combined.enrolments === 1 ? " was" : "s were"} combined, keeping the earliest dates.`;

export default function Duplicates() {
  const { data, error, reload } = useApi<{ groups: Person[][] }>("/admin/duplicates");
  const [note, setNote] = useState("");
  const done = (message: string) => { setNote(message); reload(); };

  return (
    <>
      <PageHead title="Duplicate learners" crumbs={[{ href: "/admin/users", label: "Accounts" }]}
        note="Join accounts that belong to one person. Nothing is deleted: the extra account is closed, kept as history, and counted as the person in reports." />
      <div className="page grid max-w-4xl gap-5">
        {note && <div className="sticky top-14 z-10 bg-white shadow-sm lg:top-0"><Notice>{note}</Notice></div>}
        <section className="grid gap-4">
          <h2 className="text-lg font-semibold">Possible duplicates</h2>
          <p className="text-sm">Learner accounts with the same name and date of birth (or no date). Check before joining: two different people can share a name.</p>
          {!data ? <Loading error={error} /> : !data.groups.length ? <p className="panel">No possible duplicates found.</p>
            : data.groups.map((people) => <Group key={people.map((p) => p.id).join()} people={people} onDone={done} />)}
        </section>
        <ByHand onDone={done} />
      </div>
    </>
  );
}

function Group({ people, onDone }: { people: Person[]; onDone: (note: string) => void }) {
  // Suggest keeping the account with the most courses, then the oldest.
  const [keep, setKeep] = useState(() => [...people].sort((a, b) => b.enrolments - a.enrolments || a.joinedAt.localeCompare(b.joinedAt))[0].id);
  const { run, problem, busy } = useAction();
  const kept = people.find((p) => p.id === keep)!;
  const others = people.filter((p) => p.id !== keep);

  async function join(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const reason = new FormData(e.currentTarget).get("reason");
    if (!confirm(`Join ${others.length} account${others.length === 1 ? "" : "s"} into ${kept.name} (${kept.signIn})? The joined account${others.length === 1 ? "" : "s"} will stop signing in.`)) return;
    const notes: string[] = [];
    for (const other of others) {
      const result = await run<Joined>("/admin/merge", "POST", { keep, merge: other.id, reason, confirmed: true });
      if (!result) return;
      notes.push(`${other.signIn}: ${summary(result)}`);
    }
    onDone(`Joined into ${kept.signIn}. ${notes.join(" ")}`);
  }

  return (
    <form onSubmit={join} className="panel grid gap-3">
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-semibold text-plum">Account to keep</legend>
        {people.map((p) => (
          <label key={p.id} className="flex items-start gap-3 rounded border border-line p-3 has-[:checked]:border-plum">
            <input type="radio" name="keep" className="mt-1 size-5 shrink-0 accent-[#d62d88]" checked={keep === p.id} onChange={() => setKeep(p.id)} />
            <span className="grid gap-1 text-sm">
              <span className="flex flex-wrap items-center gap-2">
                <Link href={`/admin/users/${p.id}`} className="font-semibold text-plum hover:text-brand-dark">{p.name}</Link>
                {p.child && <ChildPill />}<AccountPill status={p.status} />
              </span>
              <span className="break-all">{p.signIn} · born {p.birthDate ?? "not given"} · joined {day(p.joinedAt)} · {p.enrolments} course{p.enrolments === 1 ? "" : "s"}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {problem && <Notice tone="error">{problem}</Notice>}
      <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
      <button className="btn justify-self-start" disabled={busy}>Join into the account to keep</button>
    </form>
  );
}

function ByHand({ onDone }: { onDone: (note: string) => void }) {
  const { run, problem, busy } = useAction();

  async function join(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (!confirm(`Join ${values.merge} into ${values.keep}? ${values.merge} will stop signing in.`)) return;
    const result = await run<Joined>("/admin/merge", "POST", { keep: values.keep, merge: values.merge, reason: values.reason, confirmed: true });
    if (!result) return;
    form.reset();
    onDone(`Joined ${values.merge} into ${values.keep}. ${summary(result)}`);
  }

  return (
    <form onSubmit={join} className="panel grid gap-3">
      <h2 className="text-lg font-semibold">Join two accounts by hand</h2>
      <p className="text-sm">For duplicates the list does not find, for example a misspelt name. Use the email or username each account signs in with.</p>
      {problem && <Notice tone="error">{problem}</Notice>}
      <Field label="Account to keep" name="keep" required maxLength={200} autoCapitalize="none" spellCheck={false} />
      <Field label="Duplicate account to join into it" name="merge" required maxLength={200} autoCapitalize="none" spellCheck={false} />
      <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
      <button className="btn-quiet justify-self-start" disabled={busy}>Join accounts</button>
    </form>
  );
}
