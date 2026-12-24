export const dateTime = (value: string) => new Date(value).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

const STATUS = { new: ["New", "bg-brand text-white"], reviewing: ["Being reviewed", "bg-pale text-plum"], closed: ["Closed", "bg-plum/10 text-plum"] } as const;
const PRIORITY = { urgent: ["Urgent", "bg-red-700 text-white"], routine: ["Routine", "bg-plum/10 text-plum"], unassessed: ["Priority not set", "border border-dashed border-ink/50"] } as const;

const Pill = ({ value }: { value: readonly [string, string] }) => <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${value[1]}`}>{value[0]}</span>;

export type Status = keyof typeof STATUS;
export type Priority = keyof typeof PRIORITY;
export const StatusPill = ({ status }: { status: Status }) => <Pill value={STATUS[status]} />;
export const PriorityPill = ({ priority }: { priority: Priority }) => <Pill value={PRIORITY[priority]} />;
export const ChildPill = () => <Pill value={["Under 18", "bg-amber-200 text-plum"]} />;
