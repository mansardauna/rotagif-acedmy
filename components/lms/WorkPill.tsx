import { WORK, type WorkStatus } from "@/lib/lms/work";

export default function WorkPill({ status }: { status: WorkStatus }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${WORK[status][1]}`}>{WORK[status][0]}</span>;
}
