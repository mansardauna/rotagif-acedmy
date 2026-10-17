"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PROGRAM_HUB, STATUS_LABEL, type ProgramStatus } from "@/lib/programHub";
import { PillarChips, ProgramGlyph, StatusBadge } from "./ProgramBits";

type Filter = "all" | ProgramStatus;

const TABS: { value: Filter; label: string }[] = [
  { value: "all", label: "All programs" },
  { value: "ongoing", label: STATUS_LABEL.ongoing },
  { value: "upcoming", label: STATUS_LABEL.upcoming },
  { value: "past", label: STATUS_LABEL.past },
];

export default function ProgramHubList() {
  const [filter, setFilter] = useState<Filter>("all");

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: PROGRAM_HUB.length, ongoing: 0, upcoming: 0, past: 0 };
    PROGRAM_HUB.forEach((p) => (c[p.status] += 1));
    return c;
  }, []);

  const programs = filter === "all" ? PROGRAM_HUB : PROGRAM_HUB.filter((p) => p.status === filter);

  return (
    <section id="programs" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-12">
      <div role="tablist" aria-label="Filter programs by status" className="mb-10 flex flex-wrap gap-2">
        {TABS.map((tab) => {
          const active = filter === tab.value;
          return (
            <button
              key={tab.value}
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.value)}
              className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
                active ? "bg-secondary text-white shadow-md shadow-secondary/20" : "bg-white text-gray-600 ring-1 ring-gray-200 hover:text-secondary"
              }`}
            >
              {tab.label}
              <span className={`ml-2 text-xs ${active ? "text-white/80" : "text-gray-400"}`}>{counts[tab.value]}</span>
            </button>
          );
        })}
      </div>

      {programs.length === 0 ? (
        <p className="rounded-2xl bg-white p-10 text-center text-gray-500 ring-1 ring-gray-100">No programs here yet. Check back soon.</p>
      ) : (
        <div className="grid gap-8 md:grid-cols-2 xl:grid-cols-3">
          {programs.map((p) => {
            const href = p.externalPage ?? `/our-programs/${p.slug}`;
            return (
              <Link
                key={p.slug}
                href={href}
                className="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-gray-100 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-gradient-to-br from-[#41122B] via-[#7a1d4f] to-secondary">
                  {p.image ? (
                    <Image
                      src={p.image}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center text-white/90">
                      <ProgramGlyph icon={p.icon} className="h-16 w-16" />
                    </div>
                  )}
                  <StatusBadge status={p.status} className="absolute left-4 top-4 bg-white/95 backdrop-blur" />
                </div>
                <div className="flex flex-1 flex-col p-7">
                  <PillarChips pillars={p.pillars} />
                  <h3 className="mt-4 font-cal-sans text-2xl text-gray-900">{p.title}</h3>
                  <p className="mt-1 text-sm font-medium text-secondary">{p.tagline}</p>
                  <p className="mt-3 flex-1 leading-relaxed text-gray-600">{p.summary}</p>
                  <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-secondary">
                    Learn more
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
