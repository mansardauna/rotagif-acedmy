"use client";
import Image from "next/image";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useApi } from "@/lib/lms/api";
import { Loading } from "@/components/lms/ui";
import Ribbon from "@/components/lms/Ribbon";

export default function Certificate() {
  const { code } = useParams<{ code: string }>();
  const { data, error } = useApi<{ name: string; courseTitle: string; issuedAt: string; verifyUrl: string }>(`/certificates/${code}`);
  if (!data) return <Loading error={error} />;
  return (
    <div className="page max-w-4xl">
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        <Ribbon words="Certificate of completion" />
        <div className="p-8 sm:p-14">
          <div className="flex items-start justify-between gap-4">
            <p className="kicker">This certifies that</p>
            <Image src="/lms/logo.png" alt="ROTAGI" width={50} height={53} />
          </div>
          <h1 className="mt-4 break-words font-display text-5xl font-semibold sm:text-7xl">{data.name}</h1>
          <p className="mt-6">has completed</p>
          <p className="font-display text-3xl font-semibold text-brand-dark">{data.courseTitle}</p>
          <div className="mt-10 flex flex-wrap justify-between gap-4 border-t border-dashed border-plum/30 pt-4 text-sm">
            <p>{new Date(data.issuedAt).toLocaleDateString("en-GB", { dateStyle: "long" })}</p>
            <p className="break-all">Verify: <Link href={`/verify/${code}`} className="link">{data.verifyUrl}</Link></p>
          </div>
        </div>
        <Ribbon />
      </div>
      <button className="btn mt-6 print:hidden" onClick={() => window.print()}>Print or save as PDF</button>
    </div>
  );
}
