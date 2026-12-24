"use client";
import { useEffect, useState } from "react";

const KEY = "rotagi-academy-data-saver";
const EVENT = "rotagi-data-saver";
type Connection = { saveData?: boolean; effectiveType?: string };

// On by default when the phone says it is saving data or the connection is slow. A learner's own choice always wins.
function initial() {
  const stored = localStorage.getItem(KEY);
  if (stored !== null) return stored === "on";
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  return Boolean(c?.saveData || (c?.effectiveType && /(^|-)2g$/.test(c.effectiveType)));
}

export function useDataSaver() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    // Read after the first paint, since the server cannot know this device's setting.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOn(initial());
    const sync = () => setOn(initial());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  const set = (next: boolean) => {
    localStorage.setItem(KEY, next ? "on" : "off");
    window.dispatchEvent(new Event(EVENT));
  };
  return [on, set] as const;
}

// The whole lesson as a plain text file, to read later without a connection.
export function downloadLesson(l: { title: string; course: string; text: string; transcript: string; resources: { title: string; url: string }[] }) {
  const lines = [
    l.title, `Course: ${l.course}`, "ROTAGI Academy", "", l.text.trim(),
    ...(l.transcript ? ["", "Video transcript", "----------------", l.transcript.trim()] : []),
    ...(l.resources.length ? ["", "Resources", "---------", ...l.resources.map((r) => `${r.title}: ${r.url}`)] : []),
    "",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `${l.title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "lesson"}.txt` });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
