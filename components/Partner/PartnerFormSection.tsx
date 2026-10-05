"use client";

import { useState, useEffect, useRef } from "react";
import PartnerForm from "./PartnerForm";
import { SubmittingState, SuccessState, ErrorState } from "./FormStates";

// The partnership inquiry form, embedded at the bottom of /partner. Every
// "Partner With Us" button on the page links to #partner-form and scrolls here.
const PartnerFormSection = () => {
  const [submissionStatus, setSubmissionStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const sectionRef = useRef<HTMLElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    if (submissionStatus === "submitting") {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "auto";
    }
    return () => {
      document.body.style.overflow = "auto";
    };
  }, [submissionStatus]);

  // The thank-you and error screens replace the form in place, which changes
  // the page height. Bring the section back into view so nobody is left
  // looking at empty space further down the page.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (submissionStatus !== "submitting") {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [submissionStatus]);

  return (
    <section id="partner-form" ref={sectionRef} className="scroll-mt-24 bg-[#FDE7F3]">
      {submissionStatus === "success" ? (
        <SuccessState onReset={() => setSubmissionStatus("idle")} />
      ) : submissionStatus === "error" ? (
        <ErrorState onReset={() => setSubmissionStatus("idle")} />
      ) : (
        <div className="px-5 py-16 md:py-24 relative z-10 w-full flex justify-center">
          <PartnerForm
            onSubmitStart={() => setSubmissionStatus("submitting")}
            onSubmitSuccess={() => setSubmissionStatus("success")}
            onSubmitError={() => setSubmissionStatus("error")}
          />
        </div>
      )}

      {submissionStatus === "submitting" && <SubmittingState />}
    </section>
  );
};

export default PartnerFormSection;
