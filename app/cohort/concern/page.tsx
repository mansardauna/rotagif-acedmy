"use client";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { Field, Notice } from "@/components/cohort/ui";
import { useViewer } from "@/components/cohort/Shell";

export default function Concern() {
  const viewer = useViewer();
  const [reference, setReference] = useState("");
  const [problem, setProblem] = useState("");
  if (reference) return <div className="narrow"><Notice>Thank you. Your report was received. Reference: {reference}</Notice></div>;
  return (
    <form
      className="narrow grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        api<{ reference: string }>("/concerns", "POST", { message: f.get("message"), contact: String(f.get("contact") || "") || undefined })
          .then((r) => setReference(r.reference)).catch((x) => setProblem(x.message));
      }}
    >
      <h1 className="title">Report a concern</h1>
      <p>Tell us if something worried you or made you feel unsafe. Only child protection officers can read this.</p>
      <p className="text-sm">{viewer ? "You are signed in, so the team will see your name with this report." : "You are not signed in, so we will only know who you are if you tell us."}</p>
      <Notice>If someone is in immediate danger, contact local emergency services or a trusted adult now.</Notice>
      {problem && <Notice tone="error">{problem}</Notice>}
      <label className="block font-medium">What happened?<textarea name="message" className="field" rows={6} minLength={10} maxLength={4000} required /></label>
      <Field label="How can we reach you? (optional)" name="contact" maxLength={200} />
      <button className="btn">Send report</button>
    </form>
  );
}
