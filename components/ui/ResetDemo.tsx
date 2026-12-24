"use client";
import { useState } from "react";
import { DEMO_DATA, resetDemo } from "@/lib/demo";

// Puts the academy and the cohort portal back to their first demo data, and signs the tester out of both.
export default function ResetDemo({ className = "" }: { className?: string }) {
  const [done, setDone] = useState(false);
  if (!DEMO_DATA) return null;
  async function reset() {
    if (!confirm("Start the demo again? Everything you changed in the academy and the cohort portal on this browser will be cleared.")) return;
    await Promise.all([resetDemo("lms"), resetDemo("cohort")]);
    setDone(true);
  }
  return (
    <button type="button" onClick={reset} className={className}>
      {done ? "Demo data reset ✓" : "Reset demo data"}
    </button>
  );
}
