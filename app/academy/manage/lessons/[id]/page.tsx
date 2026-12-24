"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/lms/api";
import type { Content } from "@/lib/lms/studio";
import { Loading } from "@/components/lms/ui";
import LessonEditor from "@/components/lms/LessonEditor";

export type LessonData = {
  id: string; courseId: string; moduleTitle: string; version: number; unpublishedChanges: boolean; revision: number; draft: Content;
  can: { write: boolean; release: boolean; archive: boolean };
  versions: { version: number; title: string; publishedAt: string; publishedBy: string }[];
};

export default function ManageLesson() {
  const { id } = useParams<{ id: string }>();
  const { data, error, reload } = useApi<LessonData>(`/author/lessons/${id}`);
  if (!data) return <Loading error={error} />;
  // A new revision from the server resets the form to exactly what was saved.
  return <LessonEditor key={`${data.id}:${data.revision}:${data.version}`} lesson={data} reload={reload} />;
}
