"use client";
import { useViewer } from "@/components/cohort/Shell";

// What each staff role may do. The server checks every request; this only hides what would be refused.
export function useCan() {
  const v = useViewer();
  const has = (...roles: string[]) => Boolean(v && !v.mfaRequired && roles.some((r) => v.roles.includes(r)));
  return {
    manage: has("admin", "manager"),
    teach: has("admin", "manager", "facilitator"),
    edit: has("admin", "manager", "editor"),
  };
}

// A date-time input works in local time; the API wants an ISO time with its offset.
export const toIso = (local: string) => (local ? new Date(local).toISOString() : null);
export const toLocal = (iso?: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
