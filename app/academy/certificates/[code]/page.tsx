"use client";
import Image from "next/image";
import Link from "@/components/lms/Link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Playfair_Display } from "next/font/google";
import { useApi } from "@/lib/lms/api";
import { Loading } from "@/components/lms/ui";
import Icon from "@/components/lms/Icon";
import QrCode from "@/components/lms/QrCode";

// A classic serif for the learner's name: it reads as an award, and stays clear for every kind of name.
const serif = Playfair_Display({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], display: "swap" });

type Cert = { name: string; courseTitle: string; issuedAt: string; verifyUrl: string };

export default function Certificate() {
  const { code } = useParams<{ code: string }>();
  const { data, error } = useApi<Cert>(`/certificates/${code}`);
  const [copied, setCopied] = useState(false);
  if (!data) return <Loading error={error} />;

  const issued = new Date(data.issuedAt);
  const linkedIn = `https://www.linkedin.com/profile/add?${new URLSearchParams({
    startTask: "CERTIFICATION_NAME", name: data.courseTitle, organizationName: "ROTAGI (Reaching Out To African Girls Initiative)",
    issueYear: String(issued.getFullYear()), issueMonth: String(issued.getMonth() + 1), certUrl: data.verifyUrl, certId: code,
  })}`;
  const copy = () => navigator.clipboard?.writeText(data.verifyUrl).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });

  return (
    <div className="page grid max-w-6xl gap-6 print:m-0 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-end justify-between gap-4 print:hidden">
        <div>
          <p className="kicker">Your certificate</p>
          <h1 className="mt-1 text-[1.7rem] leading-tight">Well done, {data.name.split(" ")[0]}!</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={() => window.print()}>Print or save as PDF</button>
          <a className="btn-quiet" href={linkedIn} target="_blank" rel="noreferrer">Add to LinkedIn</a>
          <button type="button" className="btn-quiet" onClick={copy}>{copied ? "Link copied ✓" : "Copy check link"}</button>
        </div>
      </div>

      <CertificateSheet cert={data} code={code} />

      <p className="text-[0.85rem] text-ink/80 print:hidden">
        Anyone can check this certificate is genuine at <Link href={`/verify/${code}`} className="link break-all">{data.verifyUrl}</Link> using the code <b className="font-semibold text-plum">{code}</b>.
      </p>
    </div>
  );
}

function CertificateSheet({ cert, code }: { cert: Cert; code: string }) {
  const date = new Date(cert.issuedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    // Landscape A4 proportions. Sizes inside use container units, so it looks the same on a phone, a laptop and paper.
    <article aria-label={`Certificate of completion for ${cert.name}`} className="cert relative aspect-[297/210] w-full overflow-hidden bg-white shadow-[0_30px_80px_-30px_rgb(23_19_32/0.35)] [container-type:inline-size] print:shadow-none">
      {/* Fine guilloche-style background with a soft light centre */}
      <svg aria-hidden="true" className="absolute inset-0 size-full" preserveAspectRatio="none">
        <defs>
          <pattern id="cert-waves" width="36" height="18" patternUnits="userSpaceOnUse">
            <path d="M0 9 Q9 0 18 9 T36 9" fill="none" stroke="#d62d88" strokeOpacity="0.07" strokeWidth="1" />
            <path d="M0 13 Q9 4 18 13 T36 13" fill="none" stroke="#d62d88" strokeOpacity="0.04" strokeWidth="1" />
          </pattern>
          <radialGradient id="cert-glow" cx="50%" cy="45%" r="60%">
            <stop offset="0" stopColor="#fff" stopOpacity="1" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="#fdf4f9" />
        <rect width="100%" height="100%" fill="url(#cert-waves)" />
        <rect width="100%" height="100%" fill="url(#cert-glow)" />
      </svg>

      {/* Frame: a pink outer band, a thin plum rule, and ornamental corners */}
      <div aria-hidden="true" className="absolute inset-[2.2cqw] rounded-[0.6cqw] border-[0.55cqw] border-brand" />
      <div aria-hidden="true" className="absolute inset-[3.4cqw] rounded-[0.3cqw] border-[0.12cqw] border-plum/40" />
      <div aria-hidden="true" className="absolute inset-[3.8cqw] rounded-[0.2cqw] border-[0.06cqw] border-brand/40" />
      {(["left-[2.2cqw] top-[2.2cqw]", "right-[2.2cqw] top-[2.2cqw] rotate-90", "bottom-[2.2cqw] right-[2.2cqw] rotate-180", "bottom-[2.2cqw] left-[2.2cqw] -rotate-90"] as const).map((at) => (
        <Corner key={at} className={`absolute size-[7cqw] ${at}`} />
      ))}

      {/* Scanning it opens the public check page for this certificate */}
      <div className="absolute right-[9.6cqw] top-[6cqw] grid justify-items-center gap-[0.5cqw]">
        <span className="rounded-[0.5cqw] bg-white p-[0.6cqw] shadow-[0_0_0_0.1cqw_rgb(214_45_136/0.3)]">
          <QrCode value={cert.verifyUrl} label="QR code that opens the page to check this certificate" className="size-[7.4cqw]" />
        </span>
        <span className="text-[0.72cqw] font-semibold uppercase tracking-[0.18em] text-ink/70">Scan to check</span>
      </div>

      <div className="relative flex h-full flex-col items-center px-[11cqw] pb-[6.5cqw] pt-[6.2cqw] text-center">
        <div className="flex items-center gap-[1.2cqw]">
          <span className="grid size-[5.6cqw] place-items-center overflow-hidden rounded-full bg-white shadow-[0_0_0_0.15cqw_rgb(214_45_136/0.35)]">
            <Image src="/lms/logo.png" alt="ROTAGI" width={120} height={127} className="h-auto w-[4.2cqw]" />
          </span>
          <div className="text-left leading-none">
            <p className="font-display text-[2.1cqw] text-plum">ROTAGI Academy</p>
            <p className="mt-[0.4cqw] text-[0.95cqw] font-semibold uppercase tracking-[0.2em] text-brand">Reaching Out To African Girls Initiative</p>
          </div>
        </div>

        <p className="mt-[3cqw] font-display text-[5.2cqw] uppercase leading-none tracking-[0.12em] text-plum">Certificate</p>
        <p className="mt-[0.9cqw] flex items-center gap-[1.2cqw] text-[1.25cqw] font-semibold uppercase tracking-[0.42em] text-brand">
          <span className="h-px w-[5cqw] bg-brand/50" />of completion<span className="h-px w-[5cqw] bg-brand/50" />
        </p>

        <p className="mt-[2.8cqw] text-[1.35cqw] text-ink">This is proudly presented to</p>
        <p className={`${serif.className} mt-[0.6cqw] max-w-full break-words border-b-[0.12cqw] border-brand/40 px-[3cqw] pb-[0.6cqw] text-[5cqw] font-medium italic leading-[1.1] text-plum`}>{cert.name}</p>

        <p className="mt-[2cqw] max-w-[62cqw] text-[1.35cqw] leading-relaxed text-ink">for successfully completing every lesson, quiz and task in the self-paced course</p>
        <p className="mt-[0.7cqw] max-w-[66cqw] font-display text-[2.7cqw] leading-tight text-brand-dark">{cert.courseTitle}</p>

        <div className="mt-auto grid w-full grid-cols-[1fr_auto_1fr] items-end gap-[3cqw]">
          <Signature label="Date issued" value={date} />
          <Seal className="w-[11.5cqw]" />
          <Signature label="ROTAGI Academy" value={<span className={`${serif.className} italic`}>Programme Team</span>} />
        </div>

        <p className="absolute bottom-[4.6cqw] left-1/2 -translate-x-1/2 whitespace-nowrap text-[0.85cqw] tracking-wide text-ink/70">
          Certificate no. <b className="font-semibold text-plum">{code}</b> · Check it at {cert.verifyUrl.replace(/^https?:\/\//, "")}
        </p>
      </div>
    </article>
  );
}

function Signature({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid justify-items-center gap-[0.6cqw]">
      <p className="text-[1.7cqw] leading-none text-plum">{value}</p>
      <span className="h-[0.1cqw] w-full max-w-[22cqw] bg-plum/50" />
      <p className="text-[0.95cqw] font-semibold uppercase tracking-[0.2em] text-ink/80">{label}</p>
    </div>
  );
}

// Ornamental corner: layered quarter-circle flourishes in the academy pink.
function Corner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d="M0 0H100V12H12V100H0Z" fill="#d62d88" />
      <path d="M22 22h40M22 22v40" stroke="#171320" strokeOpacity=".45" strokeWidth="1.5" />
      <path d="M12 58C34 58 58 34 58 12" fill="none" stroke="#d62d88" strokeWidth="2.2" />
      <path d="M12 44C26 44 44 26 44 12" fill="none" stroke="#d62d88" strokeOpacity=".55" strokeWidth="1.5" />
      <circle cx="30" cy="30" r="6" fill="#fff" stroke="#d62d88" strokeWidth="2.2" />
      <circle cx="30" cy="30" r="2.2" fill="#d62d88" />
    </svg>
  );
}

// The academy seal: a scalloped rosette with ribbon tails and lettering around the edge.
function Seal({ className }: { className: string }) {
  const scallops = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return <circle key={i} cx={60 + Math.cos(a) * 47} cy={60 + Math.sin(a) * 47} r="7.5" fill="#d62d88" />;
  });
  return (
    <svg viewBox="0 0 120 150" aria-hidden="true" className={className}>
      <path d="M38 92 26 146l18-10 12 14 10-54Z" fill="#b0206f" />
      <path d="M82 92l12 54-18-10-12 14-10-54Z" fill="#b0206f" />
      {scallops}
      <circle cx="60" cy="60" r="47" fill="#d62d88" />
      <circle cx="60" cy="60" r="41" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.2" />
      <circle cx="60" cy="60" r="29" fill="#fff" />
      <defs><path id="seal-ring" d="M60 60m-35 0a35 35 0 1 1 70 0a35 35 0 1 1-70 0" /></defs>
      <text fill="#fff" fontSize="7.2" fontWeight="600" letterSpacing="2.4" fontFamily="var(--font-dm-sans), sans-serif">
        <textPath href="#seal-ring">ROTAGI ACADEMY ★ CERTIFIED ★ ROTAGI ACADEMY ★</textPath>
      </text>
      <path d="M60 41l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L60 69.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8Z" fill="#d62d88" />
    </svg>
  );
}
