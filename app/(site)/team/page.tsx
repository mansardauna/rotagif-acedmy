import TeamCoverflow from "@/components/team/TeamCoverflow";
import AdvisoryShowcase from "@/components/team/AdvisoryShowcase";

export default function TeamPage() {
  return (
    <main className="min-h-screen bg-white font-dm-sans">
      {/* Hero */}
      <section className="bg-secondary py-20 px-6 text-center lg:mx-4 lg:rounded-2xl mt-6 md:mt-0">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-white font-cal-sans text-4xl md:text-5xl uppercase">
            Our Team &amp; Advisory Board
          </h1>
        </div>
      </section>

      <TeamCoverflow />
      <AdvisoryShowcase />
    </main>
  );
}
