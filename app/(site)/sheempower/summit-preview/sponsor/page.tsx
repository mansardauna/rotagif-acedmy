"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Heart,
  Users,
  Users2,
  Star,
  Crown,
  Mail,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PaymentPanel, { type PaymentMethod } from "@/components/sheempower/summit/PaymentPanel";

// ⚠️ INTERNAL CONCEPT PREVIEW — visual mock only. The tiers, amounts and
// "pay" button on this page do NOT touch a real payment gateway; the flow
// below simulates what wiring it to the existing donation backend (see
// lib/services/donation.service.ts) would look and feel like, so the org
// can approve the look before that wiring is built for real.

type Tier = {
  id: string;
  name: string;
  blurb: string;
  amountNgn: number;
  amountUsd: number;
  tag?: string;
  icon: typeof Heart;
  accent: string;
  accentSoft: string;
  perks: string[];
};

const TIERS: Tier[] = [
  {
    id: "one",
    name: "Sponsor 1 Girl",
    blurb: "A single scholarship — her full day at the Summit, covered.",
    amountNgn: 15000,
    amountUsd: 9,
    icon: Heart,
    accent: "#EC4899",
    accentSoft: "#FCE7F3",
    perks: ["Funds 1 girl's full attendance", "Workshop materials & lunch covered", "Thank-you note from her cohort"],
  },
  {
    id: "five",
    name: "Sponsor 5 Girls",
    blurb: "Fund a full mentorship circle of five girls.",
    amountNgn: 75000,
    amountUsd: 45,
    icon: Users,
    accent: "#A855F7",
    accentSoft: "#F3E8FF",
    perks: ["Funds 5 girls' full attendance", "Logo on event signage", "Thank-you shoutout on socials"],
  },
  {
    id: "ten",
    name: "Sponsor 10 Girls",
    blurb: "Our most-chosen tier — sponsor a whole classroom.",
    tag: "Most Popular",
    amountNgn: 150000,
    amountUsd: 90,
    icon: Star,
    accent: "#D62D88",
    accentSoft: "#FCE7F3",
    perks: ["Funds 10 girls' full attendance", "2 event passes for your team", "Featured in a social post"],
  },
  {
    id: "twentyfive",
    name: "Sponsor 25 Girls",
    blurb: "Fund a school's worth of girls at the Summit.",
    amountNgn: 375000,
    amountUsd: 225,
    icon: Users2,
    accent: "#41122B",
    accentSoft: "#F3E8EE",
    perks: ["Funds 25 girls' full attendance", "5 event passes for your team", "On-stage shoutout during the Summit"],
  },
  {
    id: "fifty",
    name: "Sponsor 50 Girls",
    blurb: "Headline-level impact across multiple schools.",
    amountNgn: 750000,
    amountUsd: 450,
    icon: Crown,
    accent: "#7A1F5E",
    accentSoft: "#F3E8EE",
    perks: ["Funds 50 girls' full attendance", "10 event passes for your team", "Premium branding across the venue"],
  },
];

const nairaFmt = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const usdFmt = (n: number) => `$${n.toLocaleString("en-US")}`;

export default function SponsorSummitPreview() {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [selectedTier, setSelectedTier] = useState<Tier | null>(null);
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [processing, setProcessing] = useState(false);

  const [org, setOrg] = useState("");
  const [contact, setContact] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const displayAmount = selectedTier ? nairaFmt(selectedTier.amountNgn) : "—";

  const canContinueFromTier = !!selectedTier;
  const canContinueFromDetails = org && contact && email && phone;

  const handlePay = () => {
    setProcessing(true);
    // Simulated — no network call. Real integration would call
    // initDonation({ ...form, metadata: { type: "sponsorship", program: "SHE Empower Summit 2026" } })
    setTimeout(() => {
      setProcessing(false);
      setStep(3);
    }, 1800);
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-dm-sans">
      <div className="bg-black text-white text-center text-xs md:text-sm py-2 px-4">
        Concept preview — this checkout is a visual mock, not a live payment gateway.
      </div>

      {/* Header */}
      <div className="bg-[#41122B] px-6 py-14 md:py-20 text-center">
        <Link
          href="/sheempower/summit-preview"
          className="inline-flex items-center gap-2 text-white/70 hover:text-white transition-colors text-sm mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to SHE Empower Summit
        </Link>
        <p className="text-sm font-semibold tracking-wider text-pink-300 mb-3">
          SHE Empower Summit 2026
        </p>
        <h1 className="text-white font-cal-sans uppercase text-3xl md:text-5xl leading-tight max-w-2xl mx-auto">
          Sponsor a Girl&rsquo;s Seat at the Table
        </h1>
        <p className="text-white/70 max-w-xl mx-auto mt-4 text-sm md:text-base leading-relaxed">
          Every naira sponsors scholarships, workshops, and the room where an African girl
          decides tech is for her too.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 py-8">
        {["Tier", "Details", "Payment"].map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                step === i
                  ? "bg-[#D62D88] text-white"
                  : step > i
                    ? "bg-pink-50 text-[#D62D88]"
                    : "bg-gray-100 text-gray-400"
              }`}
            >
              {step > i ? <Check className="w-3.5 h-3.5" /> : <span>{i + 1}</span>}
              {label}
            </div>
            {i < 2 && <div className="w-6 h-px bg-gray-200" />}
          </div>
        ))}
      </div>

      <div className={`mx-auto px-6 pb-24 transition-[max-width] duration-300 ${step === 0 ? "max-w-7xl" : "max-w-4xl"}`}>
        <AnimatePresence mode="wait">
          {/* STEP 0 — TIER SELECTION */}
          {step === 0 && (
            <motion.div
              key="tier"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:items-stretch pt-4">
                {TIERS.map((tier) => {
                  const Icon = tier.icon;
                  const isSelected = selectedTier?.id === tier.id;
                  const isFeatured = !!tier.tag;

                  return (
                    <motion.button
                      key={tier.id}
                      onClick={() => setSelectedTier(tier)}
                      whileHover={{ y: -4 }}
                      whileTap={{ scale: 0.98 }}
                      className={`group relative text-left rounded-[28px] p-7 flex flex-col transition-colors duration-200 ${
                        isFeatured
                          ? "bg-[#41122B] text-white lg:-translate-y-3"
                          : "bg-white text-black border border-gray-100"
                      } ${
                        isSelected
                          ? isFeatured
                            ? "ring-2 ring-pink-400 shadow-2xl shadow-pink-950/20"
                            : "ring-2 ring-[#D62D88] shadow-xl shadow-pink-100"
                          : isFeatured
                            ? "shadow-xl shadow-pink-950/10"
                            : "shadow-sm hover:border-pink-200"
                      }`}
                    >
                      {tier.tag && (
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#D62D88] text-white text-[10px] font-bold uppercase tracking-widest shadow-md whitespace-nowrap">
                          {tier.tag}
                        </span>
                      )}

                      {/* Selection indicator */}
                      <div
                        className={`absolute top-6 right-6 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                          isSelected
                            ? "bg-[#D62D88] border-[#D62D88]"
                            : isFeatured
                              ? "border-white/30"
                              : "border-gray-200 group-hover:border-pink-300"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                      </div>

                      {/* Icon badge */}
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                        style={{
                          backgroundColor: isFeatured ? "rgba(255,255,255,0.1)" : tier.accentSoft,
                        }}
                      >
                        <Icon
                          className="w-5 h-5"
                          style={{ color: isFeatured ? "#F9A8D4" : tier.accent }}
                          strokeWidth={2}
                        />
                      </div>

                      <h3 className={`text-lg font-semibold ${isFeatured ? "text-white" : "text-black"}`}>
                        {tier.name}
                      </h3>
                      <p className={`mt-1.5 text-xs leading-relaxed ${isFeatured ? "text-white/60" : "text-gray-400"}`}>
                        {tier.blurb}
                      </p>

                      <div className={`mt-5 pb-5 border-b ${isFeatured ? "border-white/10" : "border-gray-100"}`}>
                        <p
                          className="text-[26px] font-cal-sans leading-none"
                          style={{ color: isFeatured ? "#fff" : tier.accent }}
                        >
                          {nairaFmt(tier.amountNgn)}
                        </p>
                        <p className={`mt-1.5 text-xs font-dm-sans ${isFeatured ? "text-white/50" : "text-gray-400"}`}>
                          ≈ {usdFmt(tier.amountUsd)}
                        </p>
                      </div>

                      <ul className="mt-5 space-y-2.5 flex-1">
                        {tier.perks.map((perk) => (
                          <li
                            key={perk}
                            className={`flex items-start gap-2 text-xs leading-relaxed ${
                              isFeatured ? "text-white/75" : "text-[#5D677C]"
                            }`}
                          >
                            <Check
                              className="w-3.5 h-3.5 mt-0.5 shrink-0"
                              style={{ color: isFeatured ? "#F9A8D4" : tier.accent }}
                            />
                            {perk}
                          </li>
                        ))}
                      </ul>
                    </motion.button>
                  );
                })}

                {/* Custom sponsorship — routes out to Contact instead of the checkout flow */}
                <Link
                  href="/contact"
                  className="group relative text-left rounded-[28px] p-7 flex flex-col justify-center items-center text-center bg-white text-black border border-dashed border-gray-200 shadow-sm hover:border-pink-300 hover:shadow-md transition-colors duration-200"
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                    style={{ backgroundColor: "#FCE7F3" }}
                  >
                    <Mail className="w-5 h-5" style={{ color: "#D62D88" }} strokeWidth={2} />
                  </div>
                  <h3 className="text-lg font-semibold text-black">Custom Sponsorship</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-gray-400">
                    Planning a large-scale or multi-year partnership? Let&rsquo;s talk numbers.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#D62D88]">
                    Contact ROTAGI
                  </span>
                </Link>
              </div>

              <div className="mt-10 flex sm:justify-end">
                <Button
                  withArrow
                  disabled={!canContinueFromTier}
                  onClick={() => canContinueFromTier && setStep(1)}
                  className="w-full sm:w-auto justify-center whitespace-nowrap bg-[#D62D88] text-white hover:bg-[#D62D88]/90 rounded-full px-6 sm:px-10 py-3.5 font-semibold shadow-lg shadow-pink-200 disabled:shadow-none disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          )}

          {/* STEP 1 — ORG DETAILS */}
          {step === 1 && (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 max-w-xl mx-auto"
            >
              <h3 className="text-black text-xl font-semibold mb-1">Sponsor Details</h3>
              <p className="text-sm text-[#5D677C] mb-6">Tell us who to thank on stage.</p>

              <div className="space-y-5">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-black">Organization / Sponsor Name</label>
                  <input
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                    placeholder="e.g. Acme Foundation"
                    className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-lg px-4 py-2.5 transition-colors"
                  />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-black">Contact Person</label>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="Full name"
                    className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-lg px-4 py-2.5 transition-colors"
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-black">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-lg px-4 py-2.5 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block mb-1.5 text-sm font-medium text-black">Phone</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 8012345678"
                      className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-lg px-4 py-2.5 transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-8 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(0)}
                  className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-[#D62D88] transition-colors py-1"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <Button
                  withArrow
                  disabled={!canContinueFromDetails}
                  onClick={() => canContinueFromDetails && setStep(2)}
                  className="w-full sm:w-auto justify-center whitespace-nowrap bg-[#D62D88] text-white hover:bg-[#D62D88]/90 rounded-full px-6 sm:px-10 py-3.5 font-semibold shadow-lg shadow-pink-200 disabled:shadow-none disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Continue to Payment
                </Button>
              </div>
            </motion.div>
          )}

          {/* STEP 2 — PAYMENT */}
          {step === 2 && (
            <motion.div
              key="payment"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="grid lg:grid-cols-[1fr_320px] gap-8 items-start"
            >
              <PaymentPanel
                method={method}
                onMethodChange={setMethod}
                amountLabel={displayAmount}
                processing={processing}
                onBack={() => setStep(1)}
                onPay={handlePay}
              />

              {/* Order summary */}
              <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm overflow-hidden lg:sticky lg:top-24">
                <div className="h-1.5 bg-gradient-to-r from-[#D62D88] to-[#41122B]" />
                <div className="p-6">
                  <h4 className="text-black font-semibold mb-5">Sponsorship Summary</h4>
                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-[#5D677C]">Tier</span>
                      <span className="text-black font-medium">{selectedTier ? selectedTier.name : "Custom"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#5D677C]">Organization</span>
                      <span className="text-black font-medium truncate max-w-[140px]">{org || "—"}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#5D677C]">Method</span>
                      <span className="text-black font-medium capitalize">
                        {method === "card" ? "Card" : method === "transfer" ? "Bank Transfer" : "Mobile Money"}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-5 border-t border-dashed border-gray-200 flex justify-between items-baseline">
                    <span className="text-[#5D677C] text-sm">Total Due</span>
                    <span className="text-[#D62D88] font-cal-sans text-2xl">{displayAmount}</span>
                  </div>

                  {selectedTier && (
                    <ul className="mt-6 pt-6 border-t border-gray-100 space-y-2.5">
                      {selectedTier.perks.map((perk) => (
                        <li key={perk} className="flex items-start gap-2 text-xs text-[#5D677C] leading-relaxed">
                          <Check className="w-3.5 h-3.5 text-[#D62D88] mt-0.5 shrink-0" />
                          {perk}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* STEP 3 — SUCCESS */}
          {step === 3 && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-12 max-w-lg mx-auto text-center"
            >
              <div className="mx-auto w-16 h-16 rounded-full bg-pink-50 flex items-center justify-center mb-6">
                <CheckCircle2 className="w-8 h-8 text-[#D62D88]" />
              </div>
              <h3 className="text-black text-2xl font-cal-sans uppercase mb-3">Thank You, Partner</h3>
              <p className="text-[#5D677C] leading-relaxed mb-6">
                {org || "Your organization"} has sponsored {displayAmount} toward the SHE Empower
                Summit 2026. A confirmation and receipt would be sent to {email || "your inbox"}.
              </p>
              <div className="rounded-xl bg-gray-50 border border-gray-100 px-5 py-3 text-xs text-gray-400 font-mono mb-8">
                MOCK-REF-{Date.now().toString().slice(-8)}
              </div>
              <Link
                href="/sheempower/summit-preview"
                className="inline-flex items-center justify-center rounded-full px-8 py-3.5 font-semibold bg-[#D62D88] text-white hover:bg-[#D62D88]/90 transition-all"
              >
                Back to Summit Page
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
