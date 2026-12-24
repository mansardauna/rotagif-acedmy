import Link from "next/link";
import Image from "next/image";

// The site footer: ROTAGI Academy and the cohort portal, and where to read the rules.
export default function Footer() {
  return (
    <footer className="flex justify-center bg-primary">
      <div className="mt-6 grid w-full gap-10 bg-black px-8 py-12 text-white shadow-xl md:grid-cols-[1.4fr_1fr_1fr] md:px-12 lg:mx-6 lg:rounded-3xl">
        <div>
          <Image src="/logo.png" alt="ROTAGI" width={60} height={63} className="h-14 w-auto rounded-full bg-white p-1" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">
            Reaching Out To African Girls Initiative. Free courses and live cohorts in AI, digital and enterprise skills for African girls and young women.
          </p>
        </div>
        <nav aria-label="Learn" className="grid content-start gap-2 text-sm">
          <p className="mb-1 font-semibold uppercase tracking-widest text-white/50">Learn</p>
          <Link href="/academy" className="hover:text-pink-300">ROTAGI Academy</Link>
          <Link href="/cohort" className="hover:text-pink-300">Live cohorts</Link>
          <Link href="/cohort/showcase" className="hover:text-pink-300">Project showcase</Link>
        </nav>
        <nav aria-label="Help" className="grid content-start gap-2 text-sm">
          <p className="mb-1 font-semibold uppercase tracking-widest text-white/50">Help</p>
          <Link href="/academy/privacy" className="hover:text-pink-300">Privacy</Link>
          <Link href="/academy/terms" className="hover:text-pink-300">Terms</Link>
          <Link href="/cohort/concern" className="hover:text-pink-300">Report a concern</Link>
        </nav>
        <p className="border-t border-white/10 pt-6 text-xs text-white/50 md:col-span-3">© {new Date().getFullYear()} ROTAGI. All rights reserved.</p>
      </div>
    </footer>
  );
}
