"use client";
import { useState } from "react";
import { DEMO_DATA, demoRequest } from "@/lib/demo";
import { saveFile } from "@/lib/demo/core";
import { Field, Notice } from "./ui";

export type Filters = { from: string; to: string; courseId: string; band: string };

export default function ExportPanel({ filters, lines, onDone }: { filters: Filters; lines: boolean; onDone: () => void }) {
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function download(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const kind = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ?? "summary";
    const reason = new FormData(e.currentTarget).get("reason");
    setBusy(true); setProblem("");
    try {
      if (DEMO_DATA) {
        // The built-in demo makes the CSV in the browser.
        const res = await demoRequest("lms", "/reports/export", "POST", { ...filters, kind, reason });
        if (res.status >= 400 || !res.file) throw new Error((res.body as { message?: string }).message || "Could not make the file");
        saveFile(res.file);
        return onDone();
      }
      const res = await fetch("/lms-api/reports/export", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...filters, kind, reason }) });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).message || "Could not make the file");
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await res.blob());
      link.download = res.headers.get("content-disposition")?.match(/filename="([^"]+)"/)?.[1] ?? "report.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
      onDone();
    } catch (err) { setProblem((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <form onSubmit={download} className="panel grid gap-3">
      <h2 className="text-lg font-semibold">Download as CSV</h2>
      <p className="text-sm">Uses the filters shown above. Every download is recorded with your name and reason. Keep files somewhere only the right people can open.</p>
      {problem && <Notice tone="error">{problem}</Notice>}
      <Field label="What is it for?" name="reason" minLength={5} maxLength={300} required />
      <div className="flex flex-wrap gap-3">
        <button className="btn" value="summary" disabled={busy}>Summary totals</button>
        {lines && <button className="btn-quiet" value="enrolments" disabled={busy}>Line by line, without names</button>}
      </div>
    </form>
  );
}
