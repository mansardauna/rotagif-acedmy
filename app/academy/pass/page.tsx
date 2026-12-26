"use client";
import Link from "@/components/lms/Link";
import { Loading } from "@/components/lms/ui";
import { useViewer } from "@/components/lms/Shell";
import { PATHWAYS } from "@/lib/lms/age";

// The learner pass from the management prototype. Its final design is still to be confirmed.
export default function Pass() {
  const user = useViewer();
  if (!user) return <Loading error={null} />;
  const pathway = PATHWAYS.find((p) => p.id === user.pathway)?.name;
  return (
    <div className="page grid max-w-xl gap-6 !pt-10">
      <h1 className="text-[1.7rem] leading-tight sm:text-[2rem]">Your learner pass</h1>
      <section aria-label="Learner pass" className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand to-plum p-7 text-white shadow-[0_24px_60px_-24px_rgb(65_18_43/0.55)]">
        <span aria-hidden="true" className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">ROTAGI Academy</p>
        <p className="mt-8 font-display text-3xl leading-tight !text-white">{user.firstName} {user.lastName}</p>
        <p className="mt-1 text-white/90">{[pathway, "Learner"].filter(Boolean).join(" · ")}</p>
        <p className="mt-8 font-mono text-xs tracking-[0.12em] text-white/70">ID {user.id.slice(-8).toUpperCase()}</p>
      </section>
      <Link href="/dashboard" className="btn justify-self-start">Go to dashboard</Link>
    </div>
  );
}
