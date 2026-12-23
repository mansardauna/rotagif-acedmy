import Link from "@/components/lms/Link";
import { Notice } from "@/components/lms/ui";

export const metadata = { title: "Privacy notice · ROTAGI Learning" };

export default function Privacy() {
  return (
    <div className="narrow grid gap-5">
      <h1 className="title">Privacy notice</h1>
      <Notice>DRAFT. This text is waiting for ROTAGI to review and approve it, including any legal and data protection review. It is plain-language placeholder wording, not a final notice.</Notice>

      <h2 className="text-xl font-semibold">What the site keeps</h2>
      <ul className="grid list-disc gap-2 pl-5">
        <li>Your name, date of birth, and the email or username you sign in with. Passwords are kept scrambled, never in plain text.</li>
        <li>For learners under 18: the parent or guardian&apos;s name, relationship and email, and a record of their consent (what they agreed to, when, and how).</li>
        <li>Your learning: courses joined, lesson progress, quiz results, work you hand in and feedback on it, and certificates.</li>
        <li>A log of important actions, such as sign-ins to staff tools, changes to accounts and course releases.</li>
        <li>Concerns that people report, which only trained child protection staff can read.</li>
      </ul>

      <h2 className="text-xl font-semibold">Who can see it</h2>
      <ul className="grid list-disc gap-2 pl-5">
        <li>You can see your own learning and certificates.</li>
        <li>An instructor sees the progress of learners in their own courses, and marks the work handed in there.</li>
        <li>Administrators manage accounts. Report viewers see totals only, without names.</li>
        <li>Checking a certificate shows the course and date only, never a name.</li>
      </ul>

      <h2 className="text-xl font-semibold">Your choices</h2>
      <p>A parent or guardian can withdraw consent for a learner under 18 at any time using the link in the email they were sent. That closes the account.</p>

      <h2 className="text-xl font-semibold">Still to be decided by ROTAGI</h2>
      <p>How long information is kept, how to ask to see or delete it, who is responsible for it, how to contact us, and the legal basis for using it are not written yet. They will be added here once ROTAGI has approved them.</p>
      <p>See also the <Link href="/terms" className="link">terms of use</Link>.</p>
    </div>
  );
}
