"use client";
import { useEffect, useState } from "react";
import { api, useApi } from "@/lib/lms/api";
import { Loading, Notice } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";

type Choices = { progress: boolean; reminders: boolean; to: "you" | "guardian" | null };
const OPTIONS: { key: "progress" | "reminders"; title: string; body: string }[] = [
  { key: "progress", title: "Progress updates", body: "When your work is marked, when you get another go at a quiz, and when a certificate is ready." },
  { key: "reminders", title: "Weekly reminders", body: "A friendly nudge if a week goes by without learning. Never more than one a week." },
];

export default function Notifications() {
  const { data, error } = useApi<Choices>("/auth/notifications");
  const [choices, setChoices] = useState<Choices | null>(null);
  const [note, setNote] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (data) setChoices(data); }, [data]);
  if (!choices) return <Loading error={error} />;

  async function change(key: "progress" | "reminders", value: boolean) {
    setNote("");
    try {
      setChoices(await api<Choices>("/auth/notifications", "PUT", { [key]: value }));
      setNote("Saved.");
    } catch (e) { setNote((e as Error).message); }
  }

  return (
    <>
      <PageHead title="Email settings" crumbs={[{ href: "/dashboard", label: "Dashboard" }]} />
      <div className="page"><div className="grid max-w-2xl gap-5">
        {choices.to === null && <Notice>There is no email address on this account, so we cannot send these emails.</Notice>}
        {choices.to === "guardian" && <Notice>These emails go to your parent or guardian, because your account has no email address of its own.</Notice>}
        <ul className="panel grid gap-0 divide-y divide-line !p-0">
          {OPTIONS.map((o) => (
            <li key={o.key} className="flex items-start justify-between gap-6 p-5">
              <div>
                <p className="font-semibold text-plum">{o.title}</p>
                <p className="mt-1 text-sm text-ink/80">{o.body}</p>
              </div>
              <label className="relative mt-1 inline-flex shrink-0 cursor-pointer">
                <input type="checkbox" role="switch" aria-label={o.title} checked={choices[o.key]} onChange={(e) => change(o.key, e.target.checked)} className="peer sr-only" />
                <span aria-hidden="true" className="relative h-6 w-11 rounded-full bg-line transition peer-checked:bg-brand peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
              </label>
            </li>
          ))}
        </ul>
        <p className="text-sm text-ink/75">Emails about your account&apos;s safety, password and consent are always sent.</p>
        {note && <p role="status" className="text-sm text-brand-dark">{note}</p>}
      </div></div>
    </>
  );
}
