"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/cohort/api";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Notice } from "@/components/cohort/ui";

// Communication preferences (PRD NT-02). Decisions, payments, account and urgent notices always send.
export default function Settings() {
  const { data, error, reload } = useApi<{ reminders: boolean }>("/auth/preferences");
  const [say, setSay] = useState("");
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead title="Settings" kicker="" />
      <div className="page grid max-w-[46rem]! gap-4">
        {say && <Notice>{say}</Notice>}
        <section className="panel grid gap-3">
          <h2 className="text-xl">Email notifications</h2>
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1" checked={data.reminders} onChange={async (e) => {
              await api("/auth/preferences", "PUT", { reminders: e.target.checked });
              setSay(e.target.checked ? "Reminders are on." : "Reminders are off."); reload();
            }} />
            <span><b className="font-semibold text-plum">Remind me by email</b><br /><span className="text-sm">A day before each live session, and two days before a task is due if you have not handed it in.</span></span>
          </label>
          <p className="text-sm text-ink/80">Emails about your application, payments, your account, changes to the schedule and urgent notices always come, whatever you choose here.</p>
        </section>
      </div>
    </>
  );
}
