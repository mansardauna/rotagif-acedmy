"use client";
import NextLink from "next/link";
import { useState } from "react";
import { to } from "@/lib/lms/nav";
import Link from "@/components/lms/Link";
import { api } from "@/lib/lms/api";
import { ADULT_AGE, PATHWAYS, ageOn, ageProblem, pathwayFor, today } from "@/lib/lms/age";
import { Field, Notice, Split } from "@/components/lms/ui";
import SiteSignIn from "@/components/lms/SiteSignIn";

// rotagif.com/signup: a learner account for ROTAGI Academy. The age rules are checked here as the date of birth is
// typed, so nobody fills in the whole form only to be told no, and checked again by the server.
export default function SignUpForm() {
  const [birthDate, setBirthDate] = useState("");
  const [pathway, setPathway] = useState("");
  const [picked, setPicked] = useState(false);
  const [error, setError] = useState("");
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);

  const age = birthDate ? ageOn(birthDate) : NaN;
  const ageError = ageProblem(birthDate);
  const pathError = ageError ? "" : ageProblem(birthDate, pathway);
  const blocked = Boolean(ageError || pathError);
  const child = !ageError && age < ADULT_AGE;

  function chooseBirthDate(value: string) {
    setBirthDate(value);
    // Suggest the pathway for this age, unless the learner has already picked one themselves.
    const fit = value && !ageProblem(value) ? pathwayFor(ageOn(value)) : null;
    if (fit && !picked) setPathway(fit.id);
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (blocked) return;
    setBusy(true); setError("");
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    try {
      const result = await api<{ status: string }>("/auth/register", "POST", {
        firstName: text("firstName"), lastName: text("lastName"), birthDate, password: text("password"),
        acceptTerms: f.get("acceptTerms") === "on",
        ...(pathway && { pathway }),
        ...(child
          ? { username: text("username"), guardian: { name: text("guardianName"), relationship: text("relationship"), email: text("guardianEmail") } }
          : { email: text("email") }),
      });
      if (result.status === "pending_guardian") setWaiting(true);
      else location.assign(to("/dashboard"));
    } catch (err) {
      setError((err as Error).message); setBusy(false);
    }
  }

  if (waiting) {
    return (
      <Split logo heading="Almost there." note="Your parent or guardian has the last word.">
        <div className="grid max-w-sm gap-4">
          <Notice>We have sent your parent or guardian a link. You can sign in after they give consent.</Notice>
          <NextLink href="/login" className="btn justify-self-start">Go to sign in</NextLink>
        </div>
      </Split>
    );
  }

  return (
    <Split logo heading="Your pass starts here." note="Ages 10 and up. Under 18? A parent or guardian says yes before your account opens.">
      <form onSubmit={submit} className="grid max-w-md gap-5">
        <h1 className="text-3xl font-semibold">Create a learner account</h1>
        {error && <Notice tone="error">{error}</Notice>}
        <SiteSignIn />
        <Field label="First name" name="firstName" autoComplete="given-name" required />
        <Field label="Last name" name="lastName" autoComplete="family-name" required />
        <div className="grid gap-2">
          <Field label="Date of birth" name="birthDate" type="date" max={today()} value={birthDate} onChange={(e) => chooseBirthDate(e.target.value)} aria-invalid={Boolean(ageError) || undefined} aria-describedby="age-note" required />
          <p id="age-note" role={ageError ? "alert" : undefined} className={`text-sm ${ageError ? "font-semibold text-red-700" : "text-ink/75"}`}>
            {ageError || (birthDate && !Number.isNaN(age) ? `You are ${age}.` : "You need to be at least 10 to join.")}
          </p>
        </div>

        <fieldset className="grid gap-2" aria-describedby="path-note">
          <legend className="mb-1 text-sm font-medium text-plum">Your pathway</legend>
          <div className="grid grid-cols-2 gap-2">
            {PATHWAYS.map((p) => {
              const fits = !birthDate || ageError ? true : age >= p.min && age <= p.max;
              return (
                <label key={p.id} className={`flex cursor-pointer flex-col rounded-xl border px-3 py-2.5 text-sm transition has-[:checked]:border-brand has-[:checked]:bg-blush ${fits ? "border-line" : "border-line opacity-55"}`}>
                  <span className="flex items-center gap-2 font-semibold text-plum">
                    <input type="radio" name="pathway" value={p.id} checked={pathway === p.id} onChange={() => { setPathway(p.id); setPicked(true); }} className="accent-[#d62d88]" required />
                    {p.name}
                  </span>
                  <span className="pl-6 text-xs text-ink/75">Ages {p.min}–{p.max}{!fits && " · not your age"}</span>
                </label>
              );
            })}
          </div>
          {pathError && <p id="path-note" role="alert" className="text-sm font-semibold text-red-700">{pathError}</p>}
        </fieldset>

        {!ageError && (child ? (
          <>
            <Field label="Choose a username" name="username" autoComplete="username" required />
            <fieldset className="card grid gap-4">
              <legend className="px-1 font-semibold">Your parent or guardian</legend>
              <Field label="Their full name" name="guardianName" required />
              <Field label="Relationship to you" name="relationship" required />
              <Field label="Their email" name="guardianEmail" type="email" required />
            </fieldset>
          </>
        ) : (
          <Field label="Email" name="email" type="email" autoComplete="email" required />
        ))}
        <Field label="Password (at least 10 characters)" name="password" type="password" autoComplete="new-password" minLength={10} required />
        <label className="flex gap-3 text-sm"><input type="checkbox" name="acceptTerms" required /> <span>I accept the <Link href="/terms" target="_blank" className="link">terms</Link> and <Link href="/privacy" target="_blank" className="link">privacy notice</Link> (drafts, waiting for ROTAGI approval).</span></label>
        <button className="btn" disabled={busy || blocked}>{busy ? "Creating your account…" : "Create account →"}</button>
        <p className="border-t border-line pt-5 text-sm">Already have an account? <NextLink href="/login" className="link">Sign in</NextLink></p>
      </form>
    </Split>
  );
}
