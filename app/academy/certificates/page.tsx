"use client";
import Link from "@/components/lms/Link";
import { useApi } from "@/lib/lms/api";
import { Loading } from "@/components/lms/ui";
import PageHead from "@/components/lms/PageHead";
import Icon from "@/components/lms/Icon";

type Data = { certificates: { code: string; courseTitle: string; issuedAt: string }[] };

export default function Certificates() {
  const { data, error } = useApi<Data>("/learn/dashboard");
  if (!data) return <Loading error={error} />;
  return (
    <>
      <PageHead title="Certificates" note="Every course you finish earns one." />
      <div className="page">
        {!data.certificates.length && <p className="panel">No certificates yet. <Link href="/dashboard" className="link">Continue a course</Link></p>}
        <ul className="grid gap-4">
          {data.certificates.map((c) => (
            <li key={c.code} className="panel flex flex-wrap items-center gap-4">
              <span className="grid size-12 place-items-center rounded-full bg-pale text-brand-dark"><Icon name="award" /></span>
              <span className="min-w-0 flex-1"><b className="block font-display text-lg text-plum">{c.courseTitle}</b><span className="text-sm">Issued {new Date(c.issuedAt).toLocaleDateString("en-GB", { dateStyle: "long" })}</span></span>
              <Link href={`/certificates/${c.code}`} className="btn-quiet">View</Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
