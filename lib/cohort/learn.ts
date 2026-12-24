"use client";
import { useParams } from "next/navigation";
import { useApi } from "./api";

// Every learner page is inside one cohort, and only ever asks for the learner's own records.
export function useCohortApi<T>(path: string) {
  const { cohortId } = useParams<{ cohortId: string }>();
  return { cohortId, ...useApi<T>(`/learn/${cohortId}${path}`) };
}

export type Session = {
  id: string; title: string; description?: string; startsAt: string; endsAt: string; joinUrl: string; location?: string;
  facilitators: string[]; materials: { label: string; url: string }[]; recordingUrl?: string; attendanceRequired: boolean;
  status: "scheduled" | "cancelled"; changes: { note: string; at: string }[];
  attendance: { status: string; checkedInAt?: string; appeal: unknown } | null;
};

export type Figures = { present: number; late: number; absent: number; excused: number; pending: number; rate: number | null; attended: number; denominator: number; formula: string };

export type Requirement = { key: string; label: string; state: "met" | "pending" | "not_met"; detail: string };

