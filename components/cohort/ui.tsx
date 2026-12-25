"use client";
import Preloader from "@/components/ui/Preloader";
import Image from "next/image";
import Link from "@/components/cohort/Link";
import { useId, useState } from "react";
import type { ApiError } from "@/lib/cohort/api";

export function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "error" }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-lg border p-4 text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-900" : "border-brand/20 bg-blush text-plum"}`}>
      {children}
    </p>
  );
}

export function Loading({ error = null }: { error?: ApiError | null }) {
  return (
    <div className="narrow">
      {error ? (
        <Notice tone="error">{error.message} {error.status === 401 && <Link href="/login" className="link">Sign in</Link>}</Notice>
      ) : (
        <Preloader />
      )}
    </div>
  );
}

export function Field({ label, type, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  // The button sits outside the label, so it never becomes part of the field's name.
  return (
    <div className="text-sm font-medium text-plum">
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input id={id} className={`field ${secret ? "pr-16" : ""}`} type={secret && shown ? "text" : type} {...(secret && { autoCapitalize: "none", spellCheck: false })} {...props} />
        {secret && (
          <button type="button" className="absolute inset-y-0 right-0 mt-1.5 min-w-16 px-3 text-sm font-semibold text-brand-dark hover:text-plum" aria-controls={id} aria-pressed={shown} aria-label="Show password" onClick={() => setShown((v) => !v)}>
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
    </div>
  );
}

// Sign-in and registration: a plum panel that says something true, beside the form.
export function Split({ heading, note, logo = true, children }: { heading: string; note: string; logo?: boolean; children: React.ReactNode }) {
  return (
    <div className="grid flex-1 lg:grid-cols-[5fr_6fr]">
      <aside className="banner relative overflow-hidden px-6 py-12 text-white lg:py-24 lg:pl-[max(1.25rem,calc((100vw-72rem)/2+1.25rem))] lg:pr-12">
        <span aria-hidden="true" className="absolute -bottom-24 -right-20 size-80 rounded-full border-[28px] border-white/10" />
        <span aria-hidden="true" className="absolute -right-6 top-10 size-28 rotate-12 rounded-3xl bg-white/10" />
        {logo && (
          <Link href="/" className="relative mb-12 inline-flex items-center gap-2.5 lg:mb-20">
            <span className="grid size-10 place-items-center rounded-lg bg-white"><Image src="/cohort/logo.png" alt="" width={28} height={30} priority /></span>
            <span className="font-display text-lg leading-none">ROTAGI Academy<span className="block pt-1 font-sans text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-white/80">SHE Tech Skills</span></span>
          </Link>
        )}
        <span className="relative mb-8 grid size-40 place-items-center rounded-full bg-white p-5 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] sm:size-48">
          <Image src="/brand/rotagi-head.png" alt="ROTAGI branded head" width={540} height={560} priority className="h-auto w-full" />
        </span>
        <p className="relative font-display text-4xl leading-[1] !text-white sm:text-6xl">{heading}</p>
        <div className="relative my-6 h-1 w-16 rounded-full bg-white/70" />
        <p className="relative max-w-sm text-lg text-white/90">{note}</p>
      </aside>
      <div className={`px-5 py-12 lg:px-16 lg:py-24 ${logo ? "flex flex-col justify-center" : ""}`}>{children}</div>
    </div>
  );
}

// Plain words for the states the portal records, so nobody reads "not_met" or a lower-case code.
const STATE_WORDS: Record<string, string> = {
  pending: "Waiting for confirmation", not_met: "Not met", met: "Met", in_review: "In review", changes_requested: "Changes requested",
  info_requested: "More information asked", not_started: "Not started", in_progress: "In progress",
};
export const stateWords = (state: string) => STATE_WORDS[state] ?? state.charAt(0).toUpperCase() + state.slice(1).replace(/_/g, " ");

export function Pill({ state, children }: { state: string; children?: React.ReactNode }) {
  const tones: Record<string, string> = {
    present: "bg-green-100 text-green-900", met: "bg-green-100 text-green-900", accepted: "bg-green-100 text-green-900", approved: "bg-green-100 text-green-900", paid: "bg-green-100 text-green-900", published: "bg-green-100 text-green-900",
    late: "bg-amber-100 text-amber-900", returned: "bg-amber-100 text-amber-900", changes_requested: "bg-amber-100 text-amber-900", waitlisted: "bg-amber-100 text-amber-900",
    absent: "bg-red-100 text-red-900", not_met: "bg-red-100 text-red-900", overdue: "bg-red-100 text-red-900", failed: "bg-red-100 text-red-900", declined: "bg-red-100 text-red-900", cancelled: "bg-red-100 text-red-900",
    excused: "bg-sky-100 text-sky-900", submitted: "bg-sky-100 text-sky-900", in_review: "bg-sky-100 text-sky-900", offered: "bg-sky-100 text-sky-900",
  };
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[state] ?? "bg-pale text-brand-dark"}`}>{children ?? stateWords(state)}</span>;
}

export function Stat({ label, value, note }: { label: string; value: React.ReactNode; note?: React.ReactNode }) {
  return (
    <div className="panel min-w-0 max-sm:!p-4">
      <p className="kicker break-words">{label}</p>
      <p className="mt-1 font-display text-2xl text-plum sm:text-3xl">{value}</p>
      {note && <p className="mt-1 text-sm">{note}</p>}
    </div>
  );
}
