"use client";
import { useEffect, useState } from "react";
import Link from "@/components/lms/Link";
import { to } from "@/lib/lms/nav";
import { siteSignIn, siteToken, type SiteProfile } from "@/lib/lms/site";
import { Field, Notice, Split } from "@/components/lms/ui";

import { ADULT_AGE, ageOn, ageProblem, today } from "@/lib/lms/age";

// First time here with a rotagif.com account: the academy still needs a date of birth (for its age rules and, under 18,
// a parent or guardian's consent) and agreement to its terms. Name and email come from rotagif.com.
export default function Join() {
  const [profile, setProfile] = useState<SiteProfile | null>(null);
  const [birthDate, setBirthDate] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [needGuardian, setNeedGuardian] = useState(false);
  const ageError = ageProblem(birthDate);
  const child = needGuardian || (Boolean(birthDate) && !ageError && ageOn(birthDate) < ADULT_AGE);

  useEffect(() => {
    if (!siteToken()) { location.replace(to("/login")); return; }
    siteSignIn<unknown>().then((r) => {
      if ("needsProfile" in r) setProfile(r);
      else location.replace(to("/dashboard"));
    }).catch((e) => setError((e as Error).message));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    try {
      if (ageError) throw new Error(ageError);
      const r = await siteSignIn<unknown>({
        ...(birthDate && { birthDate }), acceptTerms: f.get("acceptTerms") === "on",
        ...(child && { guardian: { name: text("guardianName"), relationship: text("relationship"), email: text("guardianEmail") } }),
      });
      if ("needsProfile" in r) throw new Error("Please fill in every field.");
      if (r.status === "pending_guardian") { setWaiting(true); return; }
      location.assign(to("/dashboard"));
    } catch (err) {
      // rotagif.com knew the date of birth and it is under 18: ask for the parent or guardian.
      if ((err as { body?: { needsGuardian?: boolean } }).body?.needsGuardian) setNeedGuardian(true);
      setError((err as Error).message); setBusy(false);
    }
  }

  if (waiting) return <div className="narrow"><Notice>Almost there. We have sent your parent or guardian a link. You can come in after they give consent.</Notice></div>;
  return (
    <Split logo heading="One account, two homes." note="You are signed in on rotagif.com. Two quick questions and your academy pass is ready.">
      <form onSubmit={submit} className="grid max-w-sm gap-5">
        <h1 className="text-3xl font-semibold">Finish joining the academy</h1>
        {error && <Notice tone="error">{error}</Notice>}
        {!profile && !error && <p role="status">Checking your rotagif.com account…</p>}
        {profile && (
          <>
            <p className="rounded-xl border border-line bg-white p-4 text-sm">
              Joining as <b className="font-semibold text-plum">{profile.firstName} {profile.lastName}</b><br /><span className="text-ink/75">{profile.email}</span>
            </p>
            {!profile.birthDateKnown && (
              <div className="grid gap-2">
                <Field label="Date of birth" name="birthDate" type="date" max={today()} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} aria-invalid={Boolean(ageError) || undefined} required />
                {ageError && <p role="alert" className="text-sm font-semibold text-red-700">{ageError}</p>}
              </div>
            )}
            {child && (
              <fieldset className="grid gap-4 rounded-xl border border-line p-4">
                <legend className="px-1 font-semibold">Your parent or guardian</legend>
                <p className="text-sm text-ink/80">Learners under 18 need a parent or guardian to say yes. We will email them a link.</p>
                <Field label="Their full name" name="guardianName" required />
                <Field label="Relationship to you" name="relationship" required />
                <Field label="Their email" name="guardianEmail" type="email" required />
              </fieldset>
            )}
            <label className="flex gap-3"><input type="checkbox" name="acceptTerms" required /> <span>I accept the <Link href="/terms" target="_blank" className="link">terms</Link> and <Link href="/privacy" target="_blank" className="link">privacy notice</Link> (drafts, waiting for ROTAGI approval).</span></label>
            <button className="btn" disabled={busy || Boolean(ageError)}>Open my academy pass →</button>
          </>
        )}
        <p className="border-t border-line pt-5 text-sm">Not you? <Link href="/login" className="link">Use a different account</Link></p>
      </form>
    </Split>
  );
}
