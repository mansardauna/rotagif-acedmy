import { BarChart3, Compass, GraduationCap, Laptop, MapPin, MonitorPlay, Sparkles } from "lucide-react";
import type { ProgramIcon, ProgramStatus } from "@/lib/programHub";
import { STATUS_LABEL } from "@/lib/programHub";

const STATUS_STYLE: Record<ProgramStatus, string> = {
  ongoing: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  upcoming: "bg-amber-50 text-amber-700 ring-amber-200",
  past: "bg-gray-100 text-gray-600 ring-gray-200",
};

const STATUS_DOT: Record<ProgramStatus, string> = {
  ongoing: "bg-emerald-500",
  upcoming: "bg-amber-500",
  past: "bg-gray-400",
};

export function StatusBadge({ status, className = "" }: { status: ProgramStatus; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLE[status]} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} aria-hidden="true" />
      {STATUS_LABEL[status]}
    </span>
  );
}

const ICONS = {
  school: GraduationCap,
  laptop: Laptop,
  map: MapPin,
  chart: BarChart3,
  platform: MonitorPlay,
  sparkles: Sparkles,
  compass: Compass,
} as const;

export function ProgramGlyph({ icon, className = "h-8 w-8" }: { icon: ProgramIcon; className?: string }) {
  const Icon = ICONS[icon];
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}

export function PillarChips({ pillars }: { pillars: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {pillars.map((p) => (
        <li key={p} className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-secondary">
          {p}
        </li>
      ))}
    </ul>
  );
}
