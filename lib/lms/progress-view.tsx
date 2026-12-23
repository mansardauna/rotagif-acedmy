export const day = (value: string | null) => (value ? new Date(value).toLocaleDateString("en-GB", { dateStyle: "medium" }) : "Never");

const STATES = { not_started: ["Not started", "bg-plum/10 text-plum"], in_progress: ["In progress", "bg-pale text-plum"], completed: ["Completed", "bg-brand text-white"] } as const;
export type State = keyof typeof STATES;

const pill = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold";
export const StatePill = ({ state }: { state: State }) => <span className={`${pill} ${STATES[state][1]}`}>{STATES[state][0]}</span>;
export const HelpPill = () => <span className={`${pill} bg-amber-200 text-plum`}>No attempts left</span>;
export const ClosedPill = () => <span className={`${pill} border border-dashed border-ink/50`}>Account not active</span>;
