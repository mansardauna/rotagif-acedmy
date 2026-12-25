"use client";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { formData } from "@/lib/cohort/format";
import { Field, Notice } from "@/components/cohort/ui";

// Lost the private link? It is emailed again to the address on the application, never shown here.
export default function Resend() {
  const [said, setSaid] = useState("");
  const [problem, setProblem] = useState("");
  return (
    <form className="narrow grid gap-5" onSubmit={(e) => { e.preventDefault(); api<{ message: string }>("/applications/resend", "POST", formData(e)).then((r) => setSaid(r.message)).catch((err) => setProblem(err.message)); }}>
      <h1 className="title">Track your application</h1>
      <p>Enter your application reference (it starts RTG-) and the email on the application. We will email the link again.</p>
      {said ? <Notice>{said}</Notice> : (
        <>
          {problem && <Notice tone="error">{problem}</Notice>}
          <Field label="Application reference" name="reference" required />
          <Field label="Email" name="email" type="email" required />
          <button className="btn justify-self-start">Email my link</button>
        </>
      )}
    </form>
  );
}
