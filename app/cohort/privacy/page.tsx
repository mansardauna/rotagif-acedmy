import type { Metadata } from "next";
import Link from "@/components/cohort/Link";

export const metadata: Metadata = { title: "Privacy notice (draft) · SHE Tech Skills" };

// DRAFT wording for ROTAGI to review and approve. It describes what the portal does today; it makes no
// legal claims, and every item marked "ROTAGI to confirm" needs a decision from the organisation.
export default function Privacy() {
  return (
    <div className="narrow grid gap-6">
      <header>
        <p className="kicker">Privacy notice</p>
        <h1 className="title">How the ROTAGI Cohort Portal uses information</h1>
      </header>
      <p role="note" className="border-l-[6px] border-brand bg-pale/60 p-4">
        <b>Draft for ROTAGI to approve.</b> This text explains in plain words what the portal does with information. It has not yet been
        approved by ROTAGI, and the points marked &ldquo;ROTAGI to confirm&rdquo; are still to be decided.
      </p>

      <section className="grid gap-2">
        <h2 className="text-xl">What we ask for, and why</h2>
        <ul className="list-disc pl-6">
          <li><b>When you apply:</b> your name, date of birth, email address, optional phone number and your answers to the cohort questions. We use these to decide on applications and to tell you the result.</li>
          <li><b>If you are under 18:</b> your parent or guardian&rsquo;s name, relationship and email address. We email them to ask for their consent. A place is not confirmed without it, and they can withdraw it at any time.</li>
          <li><b>If you take part:</b> your account details (an email address or a username, and a password that is stored scrambled), your attendance, your task hand-ins, your project and any feedback on it, and any help requests you send.</li>
          <li><b>Fees:</b> if a cohort has an acceptance fee, payment is made on the payment provider&rsquo;s own page. We keep the payment status, amount and reference. We never see or store card numbers.</li>
          <li><b>Records of what staff do:</b> changes to applications, attendance, accounts and consents are logged, so decisions can be checked.</li>
        </ul>
      </section>

      <section className="grid gap-2">
        <h2 className="text-xl">Who can see it</h2>
        <ul className="list-disc pl-6">
          <li>Programme staff see applications and learner records for the cohorts they work on. Facilitators see only the cohorts they are assigned to.</li>
          <li>Reports for management show totals, not names.</li>
          <li>A public project page is created only if the learner chooses it, a manager approves it and, for under-18s, a parent or guardian agrees. It shows only what the learner wrote for that page, and it can be taken down at any time.</li>
          <li>We use email and payment services to send messages and take fees. They receive only what they need to do that. ROTAGI to confirm the list of services.</li>
        </ul>
      </section>

      <section className="grid gap-2">
        <h2 className="text-xl">Your choices</h2>
        <ul className="list-disc pl-6">
          <li>A parent or guardian can withdraw consent using the link in the email we send them. Access is then paused and any public project page is taken down.</li>
          <li>A learner can take their own public page down at any time.</li>
          <li>To ask about, correct or remove information, contact ROTAGI. <b>ROTAGI to confirm:</b> the contact address and how requests are handled.</li>
        </ul>
      </section>

      <section className="grid gap-2">
        <h2 className="text-xl">How long we keep it</h2>
        <p><b>ROTAGI to confirm:</b> how long application, learner, payment and consent records are kept, and how they are deleted afterwards.</p>
      </section>

      <p><Link href="/" className="link">Back to the cohorts</Link></p>
    </div>
  );
}
