"use client";
import { useState } from "react";
import Link from "@/components/lms/Link";
import { api } from "@/lib/lms/api";
import { useDataSaver } from "@/lib/lms/dataSaver";
import { Field, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import EmailChoices from "@/components/lms/EmailChoices";
import Icon from "@/components/lms/Icon";
import { ROLE_NAMES, TOUR_EVENT, useViewer, type User } from "@/components/lms/Shell";

// Everyone's own settings, whatever their role: name, password, emails, data saver, the tour, and (staff) two-step sign-in.
export default function Settings() {
  const user = useViewer();
  if (!user) return null;
  const staff = user.roles.some((r) => r !== "learner");
  return (
    <>
      <PageHead title="Settings" crumbs={[{ href: "/dashboard", label: "Dashboard" }]} />
      <div className="page"><div className="grid max-w-3xl gap-6">
        <Card title="Your details" note="How your name appears in the academy and on new certificates.">
          <Profile user={user} />
        </Card>
        <Card title="Password" note={user.linkedSite ? "You sign in with your rotagif.com account." : "Changing it signs you out on your other devices."}>
          {user.linkedSite ? (
            <p className="text-sm text-ink/85">Change your password on rotagif.com and use it to sign in here. To set a separate academy password, use <Link href="/forgot" className="link">Forgot your password</Link>.</p>
          ) : <Password />}
        </Card>
        <Card title="Emails" note="Choose what we send you.">
          <EmailChoices />
        </Card>
        <Card title="On this device">
          <DeviceChoices />
        </Card>
        {staff && (
          <Card title="Two-step sign-in" note="Staff accounts are protected with a code from an authenticator app.">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm">{user.mfaEnabled ? "Two-step sign-in is on." : "Two-step sign-in is not set up yet."}</p>
              <Link href="/security" className="btn-quiet !min-h-9 !px-3.5 !text-[0.82rem]">Manage two-step sign-in</Link>
            </div>
          </Card>
        )}
      </div></div>
    </>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="panel grid gap-4" aria-label={title}>
      <div>
        <h2 className="font-sans text-base !font-semibold">{title}</h2>
        {note && <p className="mt-1 text-sm text-ink/75">{note}</p>}
      </div>
      {children}
    </section>
  );
}

function Profile({ user }: { user: User }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone?: "error"; text: string } | null>(null);
  const role = ROLE_NAMES[user.roles.find((r) => r !== "learner") ?? "learner"];

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setNote(null);
    try {
      await api("/auth/profile", "PUT", { firstName: String(f.get("firstName")), lastName: String(f.get("lastName")) });
      setNote({ text: "Saved. Certificates you already have keep the name they were issued in." });
    } catch (err) { setNote({ tone: "error", text: (err as Error).message }); }
    setBusy(false);
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" name="firstName" defaultValue={user.firstName} autoComplete="given-name" required maxLength={60} />
        <Field label="Last name" name="lastName" defaultValue={user.lastName} autoComplete="family-name" required maxLength={60} />
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div><dt className="text-ink/70">Signs in with</dt><dd className="font-medium text-plum">{user.email || user.username || "—"}</dd></div>
        <div><dt className="text-ink/70">Role</dt><dd className="font-medium text-plum">{role}</dd></div>
      </dl>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <button className="btn justify-self-start" disabled={busy}>{busy ? "Saving…" : "Save details"}</button>
    </form>
  );
}

function Password() {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone?: "error"; text: string } | null>(null);

  async function change(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get("next") !== f.get("again")) return setNote({ tone: "error", text: "The two new passwords are not the same." });
    setBusy(true); setNote(null);
    try {
      const r = await api<{ message: string }>("/auth/password", "POST", { current: String(f.get("current")), next: String(f.get("next")) });
      form.reset();
      setNote({ text: r.message });
    } catch (err) { setNote({ tone: "error", text: (err as Error).message }); }
    setBusy(false);
  }

  return (
    <form onSubmit={change} className="grid gap-4">
      <Field label="Current password" name="current" type="password" autoComplete="current-password" required />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="New password (at least 10 characters)" name="next" type="password" autoComplete="new-password" minLength={10} required />
        <Field label="New password again" name="again" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      {note && <Notice tone={note.tone}>{note.text}</Notice>}
      <button className="btn justify-self-start" disabled={busy}>{busy ? "Changing…" : "Change password"}</button>
    </form>
  );
}

function DeviceChoices() {
  const [saver, setSaver] = useDataSaver();
  return (
    <div className="grid gap-4">
      <label className="flex cursor-pointer items-start justify-between gap-6">
        <span>
          <span className="block font-semibold text-plum">Data saver</span>
          <span className="mt-1 block text-sm text-ink/80">Videos wait until you tap them and transcripts open by themselves. Good for mobile data.</span>
        </span>
        <input type="checkbox" role="switch" checked={saver} onChange={(e) => setSaver(e.target.checked)} className="peer sr-only" />
        <span aria-hidden="true" className="relative mt-1 h-6 w-11 shrink-0 rounded-full bg-line transition peer-checked:bg-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <span>
          <span className="block font-semibold text-plum">Guided tour</span>
          <span className="mt-1 block text-sm text-ink/80">A one-minute look around the academy.</span>
        </span>
        <button type="button" className="btn-quiet !min-h-9 !px-3.5 !text-[0.82rem]" onClick={() => window.dispatchEvent(new Event(TOUR_EVENT))}>
          <Icon name="play" size={14} />Take the tour again
        </button>
      </div>
    </div>
  );
}
