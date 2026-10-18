"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { submitPartnershipInterest } from "@/lib/services/partnership.service";

export const OPEN_SCHOOL_FORM_EVENT = "open-school-form";

/** Any button on the page can open the form; the modal below listens for this. */
export function OpenSchoolFormButton({ label, className }: { label: string; className?: string }) {
  return (
    <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SCHOOL_FORM_EVENT))} className={className}>
      {label}
    </button>
  );
}

const GIRLS_OPTIONS = ["Fewer than 50", "50 to 100", "100 to 200", "More than 200", "Not sure yet"];

type Fields = {
  school: string;
  location: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  girls: string;
  message: string;
};

const EMPTY: Fields = { school: "", location: "", name: "", role: "", email: "", phone: "", girls: "", message: "" };

const INPUT =
  "w-full rounded-lg border-2 border-[#D3D3D3] px-4 py-2.5 text-base text-gray-900 outline-0 transition-colors focus:border-[#D62D88]";

function validate(f: Fields) {
  const e: Partial<Record<keyof Fields, string>> = {};
  if (!f.school.trim()) e.school = "Enter your school's name";
  if (!f.location.trim()) e.location = "Enter the city and state";
  if (!f.name.trim()) e.name = "Enter your name";
  if (!f.role.trim()) e.role = "Enter your role at the school";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) e.email = "Enter a valid email address";
  if (!f.phone.trim()) e.phone = "Enter a phone number";
  if (f.message.trim().length < 10) e.message = "Tell us a little about your school (at least 10 characters)";
  return e;
}

export default function SchoolRequestModal({ programName }: { programName: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const { executeRecaptcha } = useGoogleReCaptcha();
  const panelRef = useRef<HTMLDivElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  // Open when any "Bring Tech Star to Your School" button is clicked.
  useEffect(() => {
    const onOpen = () => {
      returnFocusTo.current = document.activeElement as HTMLElement | null;
      setOpen(true);
    };
    window.addEventListener(OPEN_SCHOOL_FORM_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SCHOOL_FORM_EVENT, onOpen);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    if (status === "success") {
      setFields(EMPTY);
      setStatus("idle");
    }
    returnFocusTo.current?.focus?.();
  }, [status]);

  // While open: lock page scroll, close on Escape, keep Tab inside the dialog.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => firstFieldRef.current?.focus(), 50);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && status !== "submitting") close();
      if (e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([tabindex="-1"]), select, textarea',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, status, close]);

  const set = (key: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFields((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setStatus("submitting");
    try {
      let captchaToken = "";
      if (executeRecaptcha) captchaToken = await executeRecaptcha("school_request");

      // Sent to the same partnerships inbox, clearly labelled as a school request.
      const details = [
        `School: ${fields.school.trim()}`,
        `Location: ${fields.location.trim()}`,
        `Role: ${fields.role.trim()}`,
        fields.girls ? `Approximate number of girls: ${fields.girls}` : null,
      ]
        .filter(Boolean)
        .join("\n");

      await submitPartnershipInterest({
        organizationName: fields.school.trim(),
        contactName: fields.name.trim(),
        email: fields.email.trim(),
        phone: fields.phone.trim(),
        interestAreas: [`Bring ${programName} to Your School`],
        message: `${fields.message.trim()}\n\n${details}`,
        _hp: honeypot,
        captchaToken,
      });
      setStatus("success");
    } catch (err) {
      setErrorMessage(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && status !== "submitting") close();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="school-form-title"
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:max-w-xl sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="school-form-title" className="font-cal-sans text-2xl text-gray-900 sm:text-3xl">
              Bring {programName} to Your School
            </h2>
            <p className="mt-2 text-gray-600">Tell us about your school and our team will be in touch.</p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={status === "submitting"}
            className="shrink-0 rounded-full bg-gray-100 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            Close
          </button>
        </div>

        {status === "success" ? (
          <div className="py-10 text-center">
            <h3 className="font-cal-sans text-2xl text-gray-900">Thank you</h3>
            <p className="mx-auto mt-3 max-w-sm text-gray-600">
              We have received your request and will contact you at the email address you gave us.
            </p>
            <button
              type="button"
              onClick={close}
              className="mt-8 rounded-full bg-[#D62D88] px-8 py-3 font-semibold text-white hover:bg-[#D62D88]/90"
            >
              Done
            </button>
          </div>
        ) : status === "error" ? (
          <div className="py-10 text-center">
            <h3 className="font-cal-sans text-2xl text-gray-900">We could not send your request</h3>
            <p className="mx-auto mt-3 max-w-sm text-gray-600">{errorMessage}</p>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="mt-8 rounded-full bg-[#D62D88] px-8 py-3 font-semibold text-white hover:bg-[#D62D88]/90"
            >
              Try again
            </button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="mt-6 space-y-5">
            {/* Honeypot: people never see this, bots tend to fill it in */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label>
                Leave this empty
                <input type="text" name="_hp" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
              </label>
            </div>

            <Field label="School name" error={errors.school}>
              <input ref={firstFieldRef} className={INPUT} value={fields.school} onChange={set("school")} autoComplete="organization" />
            </Field>
            <Field label="School location" hint="City and state" error={errors.location}>
              <input className={INPUT} value={fields.location} onChange={set("location")} autoComplete="address-level2" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Your name" error={errors.name}>
                <input className={INPUT} value={fields.name} onChange={set("name")} autoComplete="name" />
              </Field>
              <Field label="Your role at the school" error={errors.role}>
                <input className={INPUT} value={fields.role} onChange={set("role")} placeholder="For example, Principal" />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Email address" error={errors.email}>
                <input type="email" className={INPUT} value={fields.email} onChange={set("email")} autoComplete="email" />
              </Field>
              <Field label="Phone number" error={errors.phone}>
                <input type="tel" className={INPUT} value={fields.phone} onChange={set("phone")} autoComplete="tel" />
              </Field>
            </div>
            <Field label="About how many girls could take part?" optional>
              <select className={INPUT} value={fields.girls} onChange={set("girls")}>
                <option value="">Choose one</option>
                {GIRLS_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Tell us about your school" error={errors.message}>
              <textarea
                className={`${INPUT} h-28 resize-none`}
                value={fields.message}
                onChange={set("message")}
                placeholder={`What would you like ${programName} to do for your students?`}
              />
            </Field>

            <button
              type="submit"
              disabled={status === "submitting"}
              className="w-full rounded-full bg-[#D62D88] px-8 py-3.5 font-semibold text-white shadow-lg shadow-pink-200 transition-colors hover:bg-[#D62D88]/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {status === "submitting" ? "Sending..." : "Send request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({
  label,
  hint,
  error,
  optional,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-900">
        {label}
        {hint && <span className="font-normal text-gray-500"> ({hint})</span>}
        {optional && <span className="font-normal text-gray-500"> (optional)</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-sm text-red-500">{error}</span>}
    </label>
  );
}
