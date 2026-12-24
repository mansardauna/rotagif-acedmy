"use client";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { Field, Notice } from "@/components/cohort/ui";

export default function Forgot() {
  const [message, setMessage] = useState("");
  return (
    <form
      className="narrow grid gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        api<{ message: string }>("/auth/forgot-password", "POST", Object.fromEntries(new FormData(e.currentTarget)))
          .then((r) => setMessage(r.message)).catch((x) => setMessage(x.message));
      }}
    >
      <h1 className="title">Reset your password</h1>
      {message && <Notice>{message}</Notice>}
      <Field label="Email" name="email" type="email" required />
      <button className="btn">Send reset link</button>
      <p className="text-sm">Learners who sign in with a username have no email to send a link to. Ask your programme manager or ROTAGI administrator to reset your password: they will give you a one-time link (or give it to your parent or guardian), which works once and expires after 24 hours.</p>
    </form>
  );
}
