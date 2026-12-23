"use client";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, type ApiError } from "@/lib/lms/api";
import { type Account, AccountPill, ChildPill } from "@/lib/lms/accounts";
import { day } from "@/lib/lms/progress-view";
import { useAction } from "@/lib/lms/studio";
import { Field, Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import RoleForm from "@/components/lms/RoleForm";
import ConsentPanel, { type Consent } from "@/components/lms/ConsentPanel";
import { ROLE_NAMES } from "@/components/lms/Shell";

type Entry = { id: string; action: string; by: string | null; at: string; reason: string | null; roles: { from: string[]; to: string[] } | null; disabled: boolean | null };
type Data = {
  user: Account & { age: number | null; twoStep: boolean; self: boolean }; consents: Consent[]; teaches: { id: string; title: string }[]; enrolments: number; history: Entry[];
  mergedInto: { id: string; name: string } | null; joined: { id: string; name: string; signIn: string }[];
};

const names = (roles: string[]) => roles.map((r) => ROLE_NAMES[r] ?? r).join(", ");
const ACTIONS: Record<string, string> = {
  "account.registered": "Registered", "account.mfa_enabled": "Switched on two-step sign-in", "account.mfa_reset": "Two-step sign-in reset by an administrator", "account.password_reset": "Reset their password", "account.password_reset_issued": "One-time password link issued by an administrator", "consent.resent": "Consent link sent to the guardian again",
  "user.merged": "Joined to another account as a duplicate", "user.merged_in": "A duplicate account was joined into this one",
  "consent.granted": "Guardian gave consent", "consent.recorded": "Consent recorded by staff", "consent.withdrawn": "Consent withdrawn", "consent.declined": "Guardian declined",
};
const describe = (h: Entry) =>
  h.action !== "user.changed" ? ACTIONS[h.action] ?? h.action
    : [h.roles && `Role changed from ${names(h.roles.from)} to ${names(h.roles.to)}`, h.disabled === true && "Account disabled", h.disabled === false && "Account enabled"].filter(Boolean).join(". ") || "Account changed";

export default function AccountPage() {
  const { id } = useParams<{ id: string }>();
  // Reloading keeps the page in place, so the confirmation of a change stays on screen.
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [version, setVersion] = useState(0);
  const [note, setNote] = useState("");
  // Shown once, here only: the server keeps just a hash of it.
  const [link, setLink] = useState("");
  const load = useCallback(() => api<Data>(`/admin/users/${id}`).then((d) => { setData(d); setVersion((v) => v + 1); }).catch(setError), [id]);
  useEffect(() => { load(); }, [load]);
  const saved = (message: string) => { setNote(message); load(); };
  const { run, problem, busy } = useAction();
  if (!data) return <Loading error={error} />;
  const { user } = data;
  const disabled = user.status === "disabled";

  async function resetTwoStep(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!confirm(`Reset two-step sign-in for ${user.name}? They will be signed out and must set it up again.`)) return;
    const done = await run<{ officersAlerted: boolean | null }>(`/admin/users/${id}/two-step/reset`, "POST", { reason: new FormData(form).get("reason") });
    if (!done) return;
    form.reset();
    saved(done.officersAlerted === false ? "Two-step sign-in reset, but the other Child Protection Officers could not be emailed. Tell them yourself today." : "Two-step sign-in reset. They set it up again when they next sign in.");
  }

  async function issueLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!confirm(`Make a one-time password link for ${user.name}? Only give it to them, or to their parent or guardian, once you have checked who is asking.`)) return;
    const done = await run<{ link: string }>(`/admin/users/${id}/password-reset`, "POST", { reason: new FormData(form).get("reason") });
    if (!done) return;
    form.reset();
    setLink(done.link);
    setNote("");
    load();
  }

  async function toggle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!disabled && !confirm(`Disable ${user.name}? They will be signed out at once.`)) return;
    if (await run(`/admin/users/${id}`, "PATCH", { disabled: !disabled, reason: new FormData(form).get("reason") })) { form.reset(); saved(disabled ? "Account enabled." : "Account disabled."); }
  }

  return (
    <>
      <PageHead title={user.name} crumbs={[{ href: "/admin/users", label: "Accounts" }]}
        note={<>{user.signIn} · {names(user.roles)} · joined {day(user.joinedAt)}</>}>
        <div className="flex flex-wrap gap-2">{user.child && <ChildPill />}<AccountPill status={user.status} /></div>
      </PageHead>
      <div className="page grid max-w-4xl gap-5">
        {/* Stays in sight, since the button that was pressed may be far down the page. */}
        {note && <div className="sticky top-14 z-10 bg-white shadow-sm lg:top-0"><Notice>{note}</Notice></div>}
        <section className="panel grid gap-1 text-sm">
          <p>Age: {user.age ?? "unknown"} · courses joined: {data.enrolments} · two-step sign-in: {user.twoStep ? "on" : "off"}</p>
          {data.teaches.length > 0 && <p>Instructor of: {data.teaches.map((c, i) => <span key={c.id}>{i > 0 && ", "}<Link className="link" href={`/manage/courses/${c.id}`}>{c.title}</Link></span>)}. If you remove the Instructor role, give these courses to someone else.</p>}
        </section>
        {data.joined.length > 0 && (
          <section className="panel text-sm">
            <h2 className="text-lg font-semibold">Joined duplicate accounts</h2>
            <p className="mt-1">These accounts were the same person. They are closed and counted as this one.</p>
            <ul className="mt-2 list-disc pl-5">{data.joined.map((j) => <li key={j.id}><Link className="link" href={`/admin/users/${j.id}`}>{j.name}</Link> ({j.signIn})</li>)}</ul>
          </section>
        )}
        {data.mergedInto ? (
          <Notice>This account was joined to <Link className="link" href={`/admin/users/${data.mergedInto.id}`}>{data.mergedInto.name}</Link> as a duplicate. It is kept as history and cannot sign in. Make changes on that account.</Notice>
        ) : user.self ? <Notice>This is your own account. Another administrator has to change it.</Notice> : (
          <>
            {user.child ? <Notice>Someone under 18 cannot hold a staff role.</Notice> : <RoleForm key={version} userId={id} roles={user.roles} onSaved={saved} />}
            {(user.child || data.consents.length > 0) && <ConsentPanel key={`c${version}`} userId={id} status={user.status} consents={data.consents} onSaved={saved} />}
            {user.status === "active" && (
              <form onSubmit={issueLink} className="panel grid gap-3">
                <h2 className="text-lg font-semibold">Password reset link</h2>
                <p className="text-sm">For people who cannot receive an email, such as children who sign in with a username. This makes a link that works once for one hour, and signs them out everywhere when they use it. It is shown here only once.</p>
                {link && (
                  <div className="card grid gap-2 text-sm" role="status">
                    <p className="font-semibold text-plum">Give them this link. It will not be shown again.</p>
                    <input readOnly className="field" value={link} aria-label="One-time password link" onFocus={(e) => e.currentTarget.select()} />
                    <button type="button" className="btn-quiet justify-self-start" onClick={() => navigator.clipboard?.writeText(link)}>Copy link</button>
                  </div>
                )}
                <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
                <button className="btn-quiet justify-self-start" disabled={busy}>Make a one-time link</button>
              </form>
            )}
            {user.twoStep && (
              <form onSubmit={resetTwoStep} className="panel grid gap-3">
                <h2 className="text-lg font-semibold">Reset two-step sign-in</h2>
                <p className="text-sm">Only when they have lost their authenticator, and you have checked it is really them. They are signed out, and staff powers stay locked until they set it up again.</p>
                <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
                <button className="btn-quiet justify-self-start" disabled={busy}>Reset two-step sign-in</button>
              </form>
            )}
            <form onSubmit={toggle} className="panel grid gap-3">
              <h2 className="text-lg font-semibold">{disabled ? "Enable account" : "Disable account"}</h2>
              <p className="text-sm">{disabled ? "A child stays closed until a guardian consent is in force." : "Signs them out and stops sign-in. Their records are kept."}</p>
              {problem && <Notice tone="error">{problem}</Notice>}
              <Field label="Reason (kept on the record)" name="reason" minLength={3} maxLength={500} required />
              <button className="btn-quiet justify-self-start" disabled={busy}>{disabled ? "Enable account" : "Disable account"}</button>
            </form>
          </>
        )}
        <section className="panel">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="text-lg font-semibold">History</h2><Link className="link text-sm" href={`/admin/audit?about=${id}`}>Everything logged about this account</Link></div>
          {!data.history.length && <p className="mt-2">Nothing recorded yet.</p>}
          <ol className="mt-2 divide-y divide-line">
            {data.history.map((h) => (
              <li key={h.id} className="py-3 text-sm">
                <p className="font-semibold text-plum">{describe(h)}</p>
                <p>{day(h.at)}{h.by ? ` · by ${h.by}` : ""}</p>
                {h.reason && <p className="break-words">Reason: {h.reason}</p>}
              </li>
            ))}
          </ol>
        </section>
      </div>
    </>
  );
}
