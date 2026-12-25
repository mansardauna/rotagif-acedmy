"use client";
import Image from "next/image";
import Link from "@/components/cohort/Link";
import { useCohortApi, type Requirement } from "@/lib/cohort/learn";
import { day } from "@/lib/cohort/format";
import PageHead from "@/components/cohort/PageHead";
import { Loading, Pill } from "@/components/cohort/ui";

type Data = { certificate: { code: string; title: string; name: string; issuedAt: string } | null; requirements: Requirement[]; ready: boolean };

export default function Certificate() {
  const { data, error } = useCohortApi<Data>("/certificate");
  if (!data) return <Loading error={error} />;
  const c = data.certificate;
  return (
    <>
      <div className="print:hidden"><PageHead title="Certificates">{c && <button className="btn-quiet" onClick={() => print()}>Print or save as PDF</button>}</PageHead></div>
      <div className="page grid gap-6">
        {c ? (
          <article className="badge mx-auto grid w-full max-w-3xl gap-4 px-8 pb-10 pt-14 text-center">
            <Image src="/cohort/logo.png" alt="ROTAGI" width={64} height={68} className="mx-auto" />
            <p className="kicker">Certificate of completion</p>
            <p className="font-display text-4xl text-plum">{c.name}</p>
            <p>has successfully completed</p>
            <p className="font-display text-2xl font-semibold text-plum">{c.title}</p>
            <p className="text-sm">Issued {day(c.issuedAt)} by Reaching Out To African Girls Initiative</p>
            <p className="text-xs">Check this certificate at {typeof window !== "undefined" ? location.origin : ""}/verify/{c.code}</p>
            <p className="print:hidden"><Link href={`/verify/${c.code}`} className="link text-sm">Certificate verification</Link></p>
          </article>
        ) : (
          <section className="panel">
            <h2 className="text-xl">What you need for your certificate of completion</h2>
            <ul className="mt-3 grid gap-3">
              {data.requirements.map((r) => <li key={r.key} className="flex flex-wrap items-center justify-between gap-2"><span><b className="text-plum">{r.label}</b><span className="block text-sm">{r.detail}</span></span><Pill state={r.state} /></li>)}
            </ul>
            <p className="mt-4">{data.ready ? "Everything is met. Programme staff will check and issue your certificate." : "Your certificate is issued by programme staff once every requirement is met."}</p>
          </section>
        )}
      </div>
    </>
  );
}
