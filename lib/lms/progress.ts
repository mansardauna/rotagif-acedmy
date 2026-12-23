"use client";
import { api, ApiError } from "./api";

type Update = { positionSeconds?: number; contentViewed?: true };
const KEY = "lms.pendingProgress";

const read = (): Record<string, Update> => {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch { return {}; }
};
const write = (all: Record<string, Update>) => localStorage.setItem(KEY, JSON.stringify(all));

// Progress that cannot be sent (no connection) is kept on the device and sent later.
export async function saveProgress(userId: string, lessonId: string, update: Update) {
  const key = `${userId}:${lessonId}`;
  const merged = { ...read()[key], ...update };
  try {
    const result = await api<{ completed: boolean }>(`/learn/lessons/${lessonId}/progress`, "PUT", merged);
    const all = read(); delete all[key]; write(all);
    return { saved: true, completed: result.completed };
  } catch (e) {
    if (e instanceof ApiError && e.status < 500) throw e;
    write({ ...read(), [key]: merged });
    return { saved: false, completed: false };
  }
}

// Only the signed-in learner's own queued progress is sent, which matters on shared devices.
export async function flushProgress(userId: string) {
  for (const key of Object.keys(read())) {
    const [owner, lessonId] = key.split(":");
    if (owner === userId) await saveProgress(userId, lessonId, {}).catch(() => {});
  }
}
