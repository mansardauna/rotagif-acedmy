export type Status = "active" | "pending_guardian" | "declined" | "disabled" | "merged";
export type Account = { id: string; name: string; signIn: string; roles: string[]; status: Status; child: boolean; joinedAt: string };

const STATUS: Record<Status, [string, string]> = {
  active: ["Active", "bg-pale text-plum"],
  pending_guardian: ["Waiting for guardian", "bg-amber-200 text-plum"],
  declined: ["Guardian declined", "bg-amber-200 text-plum"],
  disabled: ["Disabled", "border border-dashed border-ink/50"],
  merged: ["Joined to another account", "border border-dashed border-plum/50 text-plum"],
};
const pill = "inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold";
export const AccountPill = ({ status }: { status: Status }) => <span className={`${pill} ${STATUS[status][1]}`}>{STATUS[status][0]}</span>;
export const ChildPill = () => <span className={`${pill} bg-plum text-white`}>Under 18</span>;
