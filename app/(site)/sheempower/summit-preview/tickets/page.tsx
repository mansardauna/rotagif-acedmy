"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Ticket,
  Sparkles,
  Users,
  Minus,
  Plus,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PaymentPanel, { type PaymentMethod } from "@/components/sheempower/summit/PaymentPanel";

// ⚠️ INTERNAL CONCEPT PREVIEW — visual mock only, same as the sponsor
// checkout. The "pay" button does not touch a real payment gateway.

type TicketType = {
  id: string;
  name: string;
  blurb: string;
  amountNgn: number;
  amountUsd: number;
  tag?: string;
  icon: typeof Ticket;
  accent: string;
  accentSoft: string;
  perks: string[];
  groupSize: number;
};

const TICKET_TYPES: TicketType[] = [
  {
    id: "standard",
    name: "Standard Pass",
    blurb: "Everything you need for a full day at the Summit.",
    amountNgn: 15000,
    amountUsd: 9,
    icon: Ticket,
    accent: "#D62D88",
    accentSoft: "#FCE7F3",
    perks: ["Full-day access to all sessions", "Lunch & refreshments", "Event kit & certificate of attendance"],
    groupSize: 1,
  },
  {
    id: "vip",
    name: "VIP Pass",
    blurb: "Front-row seats and face time with our speakers.",
    tag: "Most Popular",
    amountNgn: 35000,
    amountUsd: 21,
    icon: Sparkles,
    accent: "#A855F7",
    accentSoft: "#F3E8FF",
    perks: ["Everything in Standard", "Front-row reserved seating", "Meet & greet with speakers", "Exclusive VIP gift bag"],
    groupSize: 1,
  },
  {
    id: "group",
    name: "Group Pass",
    blurb: "Bring your squad — 5 Standard passes, one purchase.",
    amountNgn: 60000,
    amountUsd: 36,
    icon: Users,
    accent: "#41122B",
    accentSoft: "#F3E8EE",
    perks: ["5 Standard passes bundled", "Save vs. buying individually", "One confirmation for the group"],
    groupSize: 5,
  },
];

const nairaFmt = (n: number) => `₦${n.toLocaleString("en-NG")}`;
const usdFmt = (n: number) => `$${n.toLocaleString("en-US")}`;

export default function TicketsSummitPreview() {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [selectedType, setSelectedType] = useState<TicketType | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [processing, setProcessing] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const units = selectedType?.id === "group" ? 1 : quantity;
  const totalNgn = selectedType ? selectedType.amountNgn * units : 0;
  const attendeeCount = selectedType ? selectedType.groupSize * units : 0;
  const displayAmount = selectedType ? nairaFmt(totalNgn) : "—";

  const canContinueFromTickets = !!selectedType;
  const canContinueFromDetails = fullName && email && phone;

  const handlePay = () => {
    setProcessing(true);
    // Simulated — no network call. Real integration would call
    // initDonation({ ...form, metadata: { type: "ticket", program: "SHE Empower Summit 2026" } })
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
          Get Your Seat at the Summit
        </h1>
        <p className="text-white/70 max-w-xl mx-auto mt-4 text-sm md:text-base leading-relaxed">
          A full day of keynotes, workshops, and community — pick the pass that fits you.
        </p>
      </div>

      {/* Step indicator */}
      <div className="flex items-center justify-center gap-2 py-8">
        {["Ticket", "Details", "Payment"].map((label, i) => (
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

      <div className={`mx-auto px-6 pb-24 transition-[max-width] duration-300 ${step === 0 ? "max-w-6xl" : "max-w-4xl"}`}>
        <AnimatePresence mode="wait">
          {/* STEP 0 — TICKET TYPE */}
          {step === 0 && (
            <motion.div
              key="ticket"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
            >
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-3 lg:items-stretch pt-4">
                {TICKET_TYPES.map((ticket) => {
                  const Icon = ticket.icon;
                  const isSelected = selectedType?.id === ticket.id;
                  const isFeatured = !!ticket.tag;

                  return (
                    <motion.button
                      key={ticket.id}
                      onClick={() => {
                        setSelectedType(ticket);
                        setQuantity(1);
                      }}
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
                      {ticket.tag && (
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#D62D88] text-white text-[10px] font-bold uppercase tracking-widest shadow-md whitespace-nowrap">
                          {ticket.tag}
                        </span>
                      )}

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

                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                        style={{ backgroundColor: isFeatured ? "rgba(255,255,255,0.1)" : ticket.accentSoft }}
                      >
                        <Icon className="w-5 h-5" style={{ color: isFeatured ? "#F9A8D4" : ticket.accent }} strokeWidth={2} />
                      </div>

                      <h3 className={`text-lg font-semibold ${isFeatured ? "text-white" : "text-black"}`}>
                        {ticket.name}
                      </h3>
                      <p className={`mt-1.5 text-xs leading-relaxed ${isFeatured ? "text-white/60" : "text-gray-400"}`}>
                        {ticket.blurb}
                      </p>

                      <div className={`mt-5 pb-5 border-b ${isFeatured ? "border-white/10" : "border-gray-100"}`}>
                        <p className="text-[26px] font-cal-sans leading-none" style={{ color: isFeatured ? "#fff" : ticket.accent }}>
                          {nairaFmt(ticket.amountNgn)}
                        </p>
                        <p className={`mt-1.5 text-xs font-dm-sans ${isFeatured ? "text-white/50" : "text-gray-400"}`}>
                          ≈ {usdFmt(ticket.amountUsd)} {ticket.groupSize > 1 ? `for ${ticket.groupSize} people` : "per person"}
                        </p>
                      </div>

                      <ul className="mt-5 space-y-2.5 flex-1">
                        {ticket.perks.map((perk) => (
                          <li
                            key={perk}
                            className={`flex items-start gap-2 text-xs leading-relaxed ${isFeatured ? "text-white/75" : "text-[#5D677C]"}`}
                          >
                            <Check className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: isFeatured ? "#F9A8D4" : ticket.accent }} />
                            {perk}
                          </li>
                        ))}
                      </ul>
                    </motion.button>
                  );
                })}
              </div>

              {/* Quantity stepper — only for single-person passes */}
              {selectedType && selectedType.groupSize === 1 && (
                <div className="mt-6 rounded-2xl border border-dashed border-gray-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-black mb-1">
                      How many {selectedType.name.replace(/Pass$/, "Passes")} do you need?
                    </label>
                    <p className="text-xs text-gray-400">Buying for friends or colleagues? Get them all in one purchase.</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:border-[#D62D88] hover:text-[#D62D88] transition-colors"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="text-lg font-semibold text-black w-6 text-center">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      className="w-9 h-9 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:border-[#D62D88] hover:text-[#D62D88] transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <p className="text-sm text-gray-400 order-2 sm:order-1">
                  {selectedType ? (
                    <>
                      Total: <span className="text-black font-semibold">{nairaFmt(totalNgn)}</span> for{" "}
                      <span className="text-black font-semibold">{attendeeCount}</span>{" "}
                      {attendeeCount === 1 ? "attendee" : "attendees"}
                    </>
                  ) : (
                    "Select a pass to continue"
                  )}
                </p>
                <Button
                  withArrow
                  disabled={!canContinueFromTickets}
                  onClick={() => canContinueFromTickets && setStep(1)}
                  className="w-full sm:w-auto order-1 sm:order-2 justify-center whitespace-nowrap bg-[#D62D88] text-white hover:bg-[#D62D88]/90 rounded-full px-6 sm:px-10 py-3.5 font-semibold shadow-lg shadow-pink-200 disabled:shadow-none disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Continue
                </Button>
              </div>
            </motion.div>
          )}

          {/* STEP 1 — ATTENDEE DETAILS */}
          {step === 1 && (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 max-w-xl mx-auto"
            >
              <h3 className="text-black text-xl font-semibold mb-1">Your Details</h3>
              <p className="text-sm text-[#5D677C] mb-6">
                We&apos;ll send your ticket{attendeeCount > 1 ? "s" : ""} and event updates here.
              </p>

              <div className="space-y-5">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-black">Full Name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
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
                      placeholder="you@example.com"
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
                {attendeeCount > 1 && (
                  <div className="rounded-xl bg-gray-50 border border-gray-100 p-4 text-xs text-gray-400 leading-relaxed">
                    Buying for {attendeeCount} people: the other attendees&apos; names would be collected on
                    a follow-up step (or on a shared registration link) once this goes live — kept out
                    of this preview to keep the form short.
                  </div>
                )}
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
                  <h4 className="text-black font-semibold mb-5">Order Summary</h4>
                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-[#5D677C]">Pass</span>
                      <span className="text-black font-medium">{selectedType?.name}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#5D677C]">Attendees</span>
                      <span className="text-black font-medium">{attendeeCount}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-[#5D677C]">Buyer</span>
                      <span className="text-black font-medium truncate max-w-[140px]">{fullName || "—"}</span>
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

                  {selectedType && (
                    <ul className="mt-6 pt-6 border-t border-gray-100 space-y-2.5">
                      {selectedType.perks.map((perk) => (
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
              <h3 className="text-black text-2xl font-cal-sans uppercase mb-3">You&apos;re In!</h3>
              <p className="text-[#5D677C] leading-relaxed mb-6">
                {attendeeCount} {attendeeCount === 1 ? "ticket" : "tickets"} booked for the SHE Empower
                Summit 2026. A confirmation and e-ticket would be sent to {email || "your inbox"}.
              </p>
              <div className="rounded-xl bg-gray-50 border border-gray-100 px-5 py-3 text-xs text-gray-400 font-mono mb-8">
                MOCK-TICKET-{Date.now().toString().slice(-8)}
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
