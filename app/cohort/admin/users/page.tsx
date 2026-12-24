"use client";
import { useState } from "react";
import { useAction, useApi } from "@/lib/cohort/api";
import { ROLE_NAMES } from "@/components/cohort/Shell";
import PageHead from "@/components/cohort/PageHead";
import { Field, Loading, Notice, Pill } from "@/components/cohort/ui";

type Account = { id: string; firstName: string; lastName: string; email?: string; username?: string; roles: string[]; mfaEnabled: boolean; status: string };
const STAFF = ["admin", "manager", "facilitator", "editor", "viewer", "safeguarding", "finance"];

export default function Accounts() {
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const query = new URLSearchParams(Object.entries({ q, role }).filter(([, v]) => v)).toString();
  const { data, error, reload } = useApi<{ users: Account[] }>(`/admin/users${query ? `?${query}` : ""}`);
  const { run, problem, busy } = useAction();
  const [open, setOpen] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  // The one-time reset link is kept only here, on screen, until it is closed. It is not stored anywhere.
  const [link, setLink] = useState<{ name: string; url: string; expiresAt: string } | null>(null);

  // Every change to someone's access needs a recorded reason.
  const ask = (what: string) => {
    const reason = prompt(`Why? (${what}) This is kept in the audit log.`)?.trim();
    if (!reason || reason.length < 5) { if (reason !== undefined) alert("Give a reason of at least a few words."); return null; }
    return reason;
  };
  const done = (text: string) => (ok: unknown) => { if (ok) { setSaid(text); reload(); } };

  return (
    <>
      <PageHead title="Accounts" note="Staff are invited here. Learner accounts come only from accepted applications." />
      <div className="page grid gap-6">
        {said && <Notice>{said}</Notice>}
        {problem && <Notice tone="error">{problem}</Notice>}
        {link && (
          <section className="panel grid gap-2" aria-live="polite">
            <h2 className="text-lg text-plum">One-time password link for {link.name}</h2>
            <p className="text-sm">Give this link to the account holder (or their parent or guardian) in person or by a channel you trust. It works once and expires {new Date(link.expiresAt).toLocaleString()}. It is shown only now: if it is lost, issue a new one.</p>
            <input readOnly className="field" value={link.url} aria-label="One-time reset link" onFocus={(e) => e.currentTarget.select()} />
            <div className="flex gap-2"><button className="btn" onClick={() => navigator.clipboard?.writeText(link.url)}>Copy link</button><button className="btn-quiet" onClick={() => setLink(null)}>Done, hide it</button></div>
          </section>
        )}
        <details className="panel">
          <summary className="cursor-pointer text-lg text-plum">Invite a staff member</summary>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const f = new FormData(form);
            run("/admin/users", "POST", { email: f.get("email"), firstName: f.get("firstName"), lastName: f.get("lastName"), roles: f.getAll("roles"), reason: f.get("reason") })
              .then((ok) => { if (ok) { form.reset(); done("Invited. They have 3 days to set a password, then set up two-step sign-in.")(ok); } });
          }}>
            <Field label="First name" name="firstName" required />
            <Field label="Last name" name="lastName" required />
            <Field label="Email" name="email" type="email" required />
            <Field label="Why are they getting access?" name="reason" minLength={5} required />
            <fieldset className="sm:col-span-2"><legend className="text-sm font-semibold text-plum">Roles</legend><div className="mt-2 flex flex-wrap gap-4">{STAFF.map((r) => <label key={r} className="flex gap-2"><input type="checkbox" name="roles" value={r} />{ROLE_NAMES[r]}</label>)}</div></fieldset>
            <button className="btn justify-self-start" disabled={busy}>Send invitation</button>
          </form>
        </details>

        <div className="flex flex-wrap items-end gap-4">
          <Field label="Search name, email or username" value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="text-sm font-semibold text-plum">Show<select className="field" value={role} onChange={(e) => setRole(e.target.value)}><option value="">Everyone</option><option value="staff">Staff only</option><option value="learner">Learners</option>{STAFF.map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}</select></label>
        </div>

        {!data ? <Loading error={error} /> : (
          <div className="panel overflow-x-auto p-0 sm:p-0">
            <table className="w-full min-w-[48rem] text-left text-sm">
              <thead className="bg-pale/50 text-plum"><tr><th className="p-3">Name</th><th className="p-3">Sign-in</th><th className="p-3">Roles</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
              <tbody>
                {data.users.map((u) => (
                  <tr key={u.id} className="border-t border-plum/10 align-top">
                    <td className="p-3 font-semibold text-plum">{u.firstName} {u.lastName}</td>
                    <td className="p-3">{u.email ?? u.username}<span className="block text-xs">{u.mfaEnabled ? "Two-step on" : "Two-step off"}</span></td>
                    <td className="p-3">{u.roles.map((r) => ROLE_NAMES[r] ?? r).join(", ")}</td>
                    <td className="p-3"><Pill state={u.status === "active" ? "accepted" : "declined"}>{u.status.replace("_", " ")}</Pill></td>
                    <td className="p-3">
                      {open === u.id ? (
                        <form className="grid gap-2" onSubmit={(e) => {
                          e.preventDefault();
                          const f = new FormData(e.currentTarget);
                          run(`/admin/users/${u.id}/roles`, "PUT", { roles: f.getAll("roles"), reason: f.get("reason") }).then((ok) => { if (ok) { setOpen(null); done("Roles changed. They have been signed out everywhere.")(ok); } });
                        }}>
                          <div className="grid gap-1">{["learner", ...STAFF].map((r) => <label key={r} className="flex gap-2"><input type="checkbox" name="roles" value={r} defaultChecked={u.roles.includes(r)} />{ROLE_NAMES[r]}</label>)}</div>
                          <input name="reason" className="field mt-0" placeholder="Reason" minLength={5} required />
                          <div className="flex gap-2"><button className="btn" disabled={busy}>Save</button><button type="button" className="btn-quiet" onClick={() => setOpen(null)}>Cancel</button></div>
                        </form>
                      ) : (
                        <div className="flex flex-wrap gap-3">
                          <button className="link" onClick={() => setOpen(u.id)}>Roles</button>
                          {u.status !== "pending_guardian" && <button className="link" onClick={() => { const reason = ask(u.status === "active" ? "disable account" : "enable account"); if (reason) run(`/admin/users/${u.id}/status`, "POST", { status: u.status === "active" ? "disabled" : "active", reason }).then(done("Account updated.")); }}>{u.status === "active" ? "Disable" : "Enable"}</button>}
                          {!u.roles.includes("admin") && u.status !== "disabled" && <button className="link" onClick={() => { const reason = ask("issue a password reset link"); if (reason) run<{ resetUrl: string; expiresAt: string }>(`/admin/users/${u.id}/password-reset`, "POST", { reason }).then((r) => r && setLink({ name: `${u.firstName} ${u.lastName}`, url: r.resetUrl, expiresAt: r.expiresAt })); }}>Reset password</button>}
                          {u.mfaEnabled && <button className="link" onClick={() => { const reason = ask("reset two-step sign-in"); if (reason) run(`/admin/users/${u.id}/two-step/reset`, "POST", { reason }).then(done("Two-step sign-in reset. They must set it up again.")); }}>Reset two-step</button>}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {data.users.length === 0 && <tr><td colSpan={5} className="p-3">No accounts match.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
