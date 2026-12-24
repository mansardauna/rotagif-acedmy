"use client";
import { to } from "@/lib/cohort/nav";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/cohort/api";
import { Notice } from "@/components/cohort/ui";

// A stand-in for the payment provider's checkout, so the whole journey can be tried locally.
// The API refuses this on any server, where Paystack's own test checkout is used instead.
export default function SimulatedCheckout() {
  const { reference } = useParams<{ reference: string }>();
  const [problem, setProblem] = useState("");
  const choose = (outcome: string) =>
    api(`/applications/simulated/${reference}`, "POST", { outcome })
      .then(() => location.assign(to(`${sessionStorage.getItem("pay-return") ?? "/"}?payment=${reference}`)))
      .catch((e) => setProblem(e.message));
  return (
    <div className="narrow grid gap-5">
      <p className="kicker">Development only</p>
      <h1 className="title">Simulated checkout</h1>
      <Notice>No money moves here. Choose what the payment provider should report for {reference}.</Notice>
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex flex-wrap gap-3">
        <button className="btn" onClick={() => choose("success")}>Payment succeeds</button>
        <button className="btn-quiet" onClick={() => choose("failed")}>Card declined</button>
        <button className="btn-quiet" onClick={() => choose("abandoned")}>Close the checkout</button>
      </div>
    </div>
  );
}
