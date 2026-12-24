"use client";
import { useState } from "react";
import { api } from "@/lib/lms/api";
import { Field, Notice } from "@/components/lms/ui";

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
      <Field label="Email you signed up with" name="email" type="email" required />
      <button className="btn">Send reset link</button>
      <p className="text-sm">Signed in with a username, not an email? A link cannot be emailed to you. Ask an ROTAGI administrator, who can check it is you and give you a one-time link to choose a new password. Parents and guardians can ask on a child's behalf.</p>
    </form>
  );
}
