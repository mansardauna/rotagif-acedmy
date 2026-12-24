"use client";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/lms/api";
import { Loading, Notice } from "@/components/lms/ui";

export default function Verify() {
  const { code } = useParams<{ code: string }>();
  const { data, error } = useApi<{ valid: boolean; revoked?: boolean; courseTitle?: string; issuedAt?: string }>(`/certificates/verify/${code}`);
  if (!data) return <Loading error={error} />;
  if (!data.valid) return <div className="narrow"><Notice tone="error">{data.revoked ? "This certificate has been withdrawn." : "No certificate matches this code."}</Notice></div>;
  return <div className="narrow"><Notice>Genuine ROTAGI certificate for “{data.courseTitle}”, issued {new Date(data.issuedAt!).toLocaleDateString("en-GB", { dateStyle: "long" })}.</Notice></div>;
}
