"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/cohort/api";
import { day } from "@/lib/cohort/format";
import { Loading, Notice } from "@/components/cohort/ui";

export default function Verify() {
  const { code } = useParams<{ code: string }>();
  const { data, error } = useApi<{ name: string; title: string; programme: string; issuedAt: string; valid: boolean }>(`/verify/${code}`);
  if (!data) return <Loading error={error} />;
  return (
    <div className="narrow grid gap-4">
      <h1 className="title">Certificate verification</h1>
      {data.valid
        ? <Notice>Genuine ROTAGI certificate of completion: <b>{data.title}</b> ({data.programme}), awarded to <b>{data.name}</b> on {day(data.issuedAt)}.</Notice>
        : <Notice tone="error">This certificate was withdrawn by ROTAGI and is no longer valid.</Notice>}
    </div>
  );
}
