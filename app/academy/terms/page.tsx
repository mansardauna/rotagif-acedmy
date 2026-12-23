import Link from "@/components/lms/Link";
import { Notice } from "@/components/lms/ui";

export const metadata = { title: "Terms of use · ROTAGI Learning" };

export default function Terms() {
  return (
    <div className="narrow grid gap-5">
      <h1 className="title">Terms of use</h1>
      <Notice>DRAFT. This text is waiting for ROTAGI to review and approve it. It is plain-language placeholder wording, not final terms. It must be replaced or approved before real learners use this site.</Notice>

      <h2 className="text-xl font-semibold">Using ROTAGI Learning</h2>
      <ul className="grid list-disc gap-2 pl-5">
        <li>ROTAGI Learning is a place to follow courses made by ROTAGI, take quizzes, hand in work and earn certificates.</li>
        <li>Give true information when you register, and keep your password to yourself. One person, one account.</li>
        <li>Learners under 18 need a parent or guardian to say yes before the account opens. They can take that consent back at any time, and the account then closes.</li>
        <li>Be kind. Do not share other people&apos;s private details, and do not hand in work that is not yours.</li>
        <li>The lessons and materials belong to ROTAGI or the people who made them. Use them for your own learning.</li>
        <li>If something worries you, use <Link href="/concern" className="link">Report a concern</Link>.</li>
        <li>ROTAGI may close an account that breaks these rules. We will say why.</li>
      </ul>

      <h2 className="text-xl font-semibold">Still to be decided by ROTAGI</h2>
      <p>The legal wording, who runs the service, how to contact us, how disputes are handled and which law applies are not written yet. They will be added here once ROTAGI has approved them.</p>
      <p>See also the <Link href="/privacy" className="link">privacy notice</Link>.</p>
    </div>
  );
}
