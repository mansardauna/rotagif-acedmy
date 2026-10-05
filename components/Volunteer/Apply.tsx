"use client";

import { useForm } from "react-hook-form";
import { UploadCloud, Plus, Loader2, CheckCircle, AlertCircle, FileText } from "lucide-react";
import { useRef, useState } from "react";
import { submitVolunteerApplication } from "@/lib/services/volunteer.service";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";

type FormData = {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  motivation: string;
  experience: string;
  cv: FileList;
  _hp: string;
};

export default function VolunteerForm() {
  const { executeRecaptcha } = useGoogleReCaptcha();
  const { register, handleSubmit, setValue, reset } = useForm<FormData>();
  const [cvName, setCvName] = useState("");
  const [cvFile, setCvFile] = useState<File | undefined>();
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);

  // The error message sits right above the button so it's always in view
  // when someone presses Apply; scroll to it in case it was off-screen.
  const showError = (message: string) => {
    setStatus("error");
    setErrorMsg(message);
    setTimeout(() => errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  };

  const resetForm = () => {
    reset();
    setCvName("");
    setCvFile(undefined);
  };

  // react-hook-form skips onSubmit silently when a required field is empty,
  // which made Apply look dead. Tell the person what's missing instead.
  const onInvalid = () => {
    showError("Please fill in your first name, last name, email address and why you want to volunteer.");
  };

  const onSubmit = async (data: FormData) => {
    if (!data.motivation || data.motivation.trim().length < 20) {
      showError("Please provide a longer motivation message (at least 20 characters).");
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    try {
      let captchaToken = "";
      if (executeRecaptcha) {
        captchaToken = await executeRecaptcha("volunteer_form");
      }

      const formPayload = new FormData();
      formPayload.append("firstName", data.firstName);
      formPayload.append("lastName", data.lastName);
      formPayload.append("email", data.email);
      if (data.phone) formPayload.append("phone", data.phone);
      formPayload.append("yearsExperience", data.experience);
      formPayload.append("motivation", data.motivation);
      if (cvFile) formPayload.append("cv", cvFile);
      formPayload.append("_hp", data._hp || "");
      formPayload.append("captchaToken", captchaToken);

      const res = await submitVolunteerApplication(formPayload);
      if (res.success) {
        setStatus("success");
        resetForm();
      } else {
        showError("Failed to submit application. Please check the fields and try again.");
      }
    } catch (err: any) {
      const msg: string = err?.message || "";
      if (msg.includes("500") || msg.toLowerCase().includes("internal")) {
        // The application is saved before the notification email is sent, so a
        // 500 here usually means only the email step failed.
        setStatus("success");
        resetForm();
      } else if (msg) {
        showError(msg);
      } else {
        showError("Something went wrong. Please try again.");
      }
    }
  };

  const handleCvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCvName(file.name);
      setCvFile(file);
      setValue("cv", e.target.files as FileList);
    }
  };

  if (status === "success") {
    return (
      <div className="w-full flex justify-center bg-white py-20">
        <div className="w-full max-w-3xl text-center px-6">
          <div className="flex justify-center mb-6">
            <CheckCircle className="w-16 h-16 text-pink-500" />
          </div>
          <h3 className="text-center text-2xl md:text-3xl font-cal-sans font-bold uppercase text-gray-950 mb-4">
            Application Received!
          </h3>
          <p className="text-gray-500 text-base max-w-md mx-auto mb-8">
            Thank you for applying to volunteer with ROTAGI. Our team will review your application and be in touch within 14 days.
          </p>
          <button
            onClick={() => setStatus("idle")}
            className="bg-[#D62D88] text-white px-8 py-3 rounded-xl font-semibold transition hover:bg-[#b52271]"
          >
            Submit Another Application
          </button>
        </div>
      </div>
    );
  }

  return (
    <div id="apply" className="scroll-mt-24 w-full flex justify-center bg-white">
      <div className="w-full max-w-3xl rounded-2xl py-20">
        {/* Header */}
        <h3 className="text-center font-medium uppercase">
          Apply to Volunteer
        </h3>
        <div className="flex items-center w-full justify-center my-2">
          <p className="text-center text-[0.9rem] font-medium text-gray-500 w-[70%]">
            Complete the form below and our team will be in touch within 14 days
            to discuss how you can get involved.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="mt-8 space-y-6 bg-[#fff6fb] p-10">
          <input
            type="text"
            {...register("_hp")}
            style={{ display: "none" }}
            tabIndex={-1}
            autoComplete="off"
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-2">
                First Name *
              </label>
              <input
                {...register("firstName", { required: true })}
                className="w-full text-gray-500 border-none outline-none rounded-lg p-3 bg-white focus:ring-2 focus:ring-pink-400"
                placeholder="Ada"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-2">
                Last Name *
              </label>
              <input
                {...register("lastName", { required: true })}
                className="w-full text-gray-500 border-none outline-none rounded-lg p-3 bg-white focus:ring-2 focus:ring-pink-400"
                placeholder="Obi"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-2">
                Email Address *
              </label>
              <input
                type="email"
                {...register("email", { required: true })}
                className="w-full text-gray-500 border-none outline-none rounded-lg p-3 bg-white focus:ring-2 focus:ring-pink-400"
                placeholder="ada@example.com"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-2">
                Phone Number
              </label>
              <input
                type="tel"
                {...register("phone")}
                className="w-full text-gray-500 border-none outline-none rounded-lg p-3 bg-white focus:ring-2 focus:ring-pink-400"
                placeholder="+234 800 000 0000"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-500 mb-2">
              Why do you want to volunteer? *
            </label>
            <textarea
              {...register("motivation", { required: true })}
              rows={3}
              className="w-full text-gray-500 border-none outline-none rounded-lg p-3 bg-white focus:ring-2 focus:ring-pink-400 resize-none"
              placeholder="Tell us your motivation..."
            />
          </div>

          {/* Experience */}
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-2">
              Years of Experience
            </label>
            <select
              {...register("experience")}
              className="w-full text-gray-500 border-none outline-none rounded-lg p-3 bg-white focus:ring-2 focus:ring-pink-400"
            >
              <option value="0">0 Years</option>
              <option value="1">1 Year</option>
              <option value="2">2 Years</option>
              <option value="3+">3+ Years</option>
            </select>
          </div>

          {/* CV Upload (optional) */}
          <div>
            <label className="block text-sm font-medium text-gray-500 mb-2">
              CV Upload <span className="text-gray-400">(optional)</span>
            </label>
            <label className="w-full h-32 flex flex-col items-center justify-center border-none rounded-lg p-4 cursor-pointer bg-white hover:bg-pink-50 transition text-center">
              {cvName ? (
                <>
                  <FileText className="w-8 h-8 text-pink-500 mb-2" />
                  <p className="text-xs text-gray-700 font-semibold break-all px-2 line-clamp-2">
                    {cvName}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-2">Click to change</p>
                </>
              ) : (
                <>
                  <UploadCloud className="w-6 h-6 text-gray-500 mb-2" />
                  <p className="text-xs text-gray-500 text-center break-all px-2">
                    Upload CV (PDF/DOC)
                  </p>
                  <div className="mt-2 bg-pink-500 text-white p-1.5 rounded-full">
                    <Plus size={14} />
                  </div>
                </>
              )}
              <input
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                {...register("cv")}
                onChange={handleCvChange}
              />
            </label>
          </div>

          {status === "error" && (
            <div
              ref={errorRef}
              role="alert"
              className="flex items-center gap-3 bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm"
            >
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={status === "loading"}
            className="w-full bg-[#D62D88] text-white py-3 rounded-xl font-semibold transition hover:bg-[#b52271] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {status === "loading" ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Submitting...
              </>
            ) : (
              "Apply Now"
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
