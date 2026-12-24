"use client";
import { useState } from "react";
import { api } from "./api";

export type Question = { prompt: string; options: string[]; correct: number[] };
export type Content = {
  title: string; youtubeId: string | null; text: string; transcript: string;
  resources: { title: string; url: string }[];
  quiz: { passPercent: number; maxAttempts: number; questions: Question[] } | null;
  assignment: Task | null;
};
export type Task = { instructions: string; allowText: boolean; allowFile: boolean };

// Runs a change and keeps its error message where the screen can show it.
export function useAction() {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  async function run<T = unknown>(path: string, method: string, body: unknown): Promise<T | null> {
    setBusy(true); setProblem("");
    try { return await api<T>(path, method, body); }
    catch (e) { setProblem((e as Error).message); return null; }
    finally { setBusy(false); }
  }
  return { run, problem, busy };
}

// Accepts a full YouTube address or the bare 11-character ID.
export function youtubeId(input: string) {
  const value = input.trim();
  const found = value.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([A-Za-z0-9_-]{11})/);
  return found ? found[1] : value || null;
}
