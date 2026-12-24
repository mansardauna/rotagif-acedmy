export type WorkStatus = "submitted" | "accepted" | "returned";
export const WORK: Record<WorkStatus, [string, string]> = {
  submitted: ["Waiting for feedback", "bg-amber-200 text-plum"],
  accepted: ["Accepted", "bg-brand text-white"],
  returned: ["Sent back for changes", "bg-pale text-plum"],
};
export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);
