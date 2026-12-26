"use client";
import Image from "next/image";
import { useParams } from "next/navigation";
import Link from "@/components/lms/Link";
import { getAllPrograms, getProgramBySlug } from "@/lib/programs";

// The prototype's one-line summary of each pathway.
const LINES: Record<string, string> = {
  "she-ignite": "Explore, discover and develop foundational skills.",
  "she-blossom": "Develop practical skills, creativity and confidence.",
  "she-blaze": "Build skills for future education and career opportunities.",
  "she-ascend": "Develop professional and entrepreneurial capabilities.",
};

// One learning pathway, in the academy's own style.
export default function Program() {
  const { slug } = useParams<{ slug: string }>();
  const program = getProgramBySlug(slug);
  if (!program) {
    return (
      <div className="wrap pb-20">
        <h1 className="text-3xl">Pathway not found</h1>
        <p className="mt-2">That pathway does not exist. <Link href="/programs" className="link">See all pathways</Link></p>
      </div>
    );
  }
  const all = getAllPrograms();
  const stage = all.findIndex((p) => p.slug === program.slug);
  const next = all[stage + 1];
  const lists = [program.achievements, program.prerequisites, program.benefits];

  return (
    <div className="wrap pb-20">
      <Link href="/programs" className="link text-sm">← All pathways</Link>

      <header className="mt-6 max-w-3xl">
        <p className="kicker">ROTAGI Academy · {program.ageRange.replace("-", "–")}</p>
        <h1 className="mt-2 text-4xl leading-[1.05] sm:text-6xl">{program.name}</h1>
        <p className="mt-3 text-xl font-semibold text-brand-dark">{LINES[program.slug] ?? program.headline}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="chip">Stage {stage + 1} · {program.level}</span>
          <span className="chip">{program.headline}</span>
          <span className="chip">{program.duration === "Self-paced" ? "Online · self-paced" : program.duration}</span>
        </div>
      </header>

      <div className="relative mt-8 aspect-[1192/503] overflow-hidden rounded-xl bg-blush">
        <Image src={program.detailImage} alt={`${program.name} participants`} fill priority sizes="(min-width: 1280px) 72rem, 100vw" className="object-cover" />
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          <h2 className="text-2xl">About this pathway</h2>
          <p className="mt-3 text-lg leading-relaxed">Age-appropriate learning opportunities across technology and other relevant subject areas.</p>
          <p className="mt-4 leading-relaxed">{program.tagline}</p>
          <p className="mt-4 leading-relaxed">{program.description}</p>
          <p className="mt-4 text-sm">{program.schedule}.</p>
        </div>
        <aside className="panel self-start">
          <p className="font-display text-xl text-plum">Ready to start?</p>
          <p className="mt-2 text-sm">Get your free learner pass to join the {program.name} courses as they open.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/" className="btn">Explore courses</Link>
            <Link href="/register" className="btn-quiet">Get your learner pass</Link>
          </div>
        </aside>
      </div>

      <h2 className="mt-12 text-2xl">Learning opportunities</h2>
      <div className="mt-5 grid gap-5 md:grid-cols-3">
        {lists.map((l) => (
          <section key={l.title} className="rounded-xl border border-line bg-white p-6" aria-label={l.title}>
            <h2 className="text-xl">{l.title}</h2>
            <ul className="mt-3 grid gap-2 text-sm">
              {l.items.map((i) => <li key={i} className="flex gap-2"><span className="text-brand" aria-hidden="true">✓</span>{i}</li>)}
            </ul>
          </section>
        ))}
      </div>

      {next && (
        <Link href={`/programs/${next.slug}`} className="mt-12 flex items-center justify-between gap-4 rounded-xl bg-blush p-6 hover:bg-pale">
          <span><span className="kicker">Next stage</span><span className="mt-1 block font-display text-2xl text-plum">{next.name} · {next.ageRange}</span></span>
          <span className="btn">Explore →</span>
        </Link>
      )}
    </div>
  );
}
