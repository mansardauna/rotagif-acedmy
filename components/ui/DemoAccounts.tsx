"use client";
import { useState } from "react";

// The demo accounts panel on the academy and cohort sign-in pages (see lib/demo.ts for when it shows).
// Testers see every role, its username and the shared password, and can sign in with one click.
export default function DemoAccounts({ accounts, password, busy, onPick, note }: {
  accounts: readonly (readonly [string, string])[]; password: string; busy: boolean; onPick: (login: string) => void; note?: string;
}) {
  const [copied, setCopied] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(password); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* no clipboard */ } };
  return (
    <fieldset className="grid gap-3 rounded-xl border border-dashed border-brand/40 bg-blush p-4">
      <legend className="px-1 text-xs font-semibold uppercase tracking-[0.12em] text-brand-dark">Demo accounts for testing</legend>
      <p className="text-xs text-ink/80">Choose a role to sign in as it. {note}</p>
      <ul className="grid gap-1.5 sm:grid-cols-2">
        {accounts.map(([login, role]) => (
          <li key={login}>
            <button type="button" disabled={busy} onClick={() => onPick(login)}
              className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2 text-left hover:border-brand/40 hover:bg-white/70 disabled:opacity-60">
              <span className="min-w-0"><b className="block text-[13px] font-semibold text-plum">{role}</b><span className="block truncate font-mono text-[11px] text-ink/70">{login}</span></span>
              <span className="shrink-0 text-xs font-semibold text-brand-dark" aria-hidden="true">Sign in →</span>
            </button>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap items-center gap-2 text-xs text-ink/80">
        Password for every demo account: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[12px] text-plum">{password}</code>
        <button type="button" onClick={copy} className="font-semibold text-brand-dark hover:underline">{copied ? "Copied" : "Copy"}</button>
      </p>
    </fieldset>
  );
}
