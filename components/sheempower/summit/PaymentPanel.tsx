"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  CreditCard,
  Landmark,
  Smartphone,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import Button from "@/components/ui/Button";

// Shared checkout UI for the SHE Empower Summit concept previews (sponsor
// and ticket flows). Visual mock only — see the ⚠️ notice on each page
// that renders this panel.

export type PaymentMethod = "card" | "transfer" | "mobile";

type PaymentPanelProps = {
  method: PaymentMethod;
  onMethodChange: (method: PaymentMethod) => void;
  amountLabel: string;
  processing: boolean;
  onBack: () => void;
  onPay: () => void;
};

export default function PaymentPanel({
  method,
  onMethodChange,
  amountLabel,
  processing,
  onBack,
  onPay,
}: PaymentPanelProps) {
  const [cardNumber, setCardNumber] = useState("");
  const [cardName, setCardName] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [cardFlipped, setCardFlipped] = useState(false);

  const formatCardNumber = (raw: string) =>
    raw.replace(/[^0-9]/g, "").slice(0, 16).replace(/(.{4})/g, "$1 ").trim();

  const formatExpiry = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, "").slice(0, 4);
    return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
  };

  return (
    <div className="bg-white rounded-[28px] border border-gray-100 shadow-sm p-8">
      {/* Segmented method tabs */}
      <div className="relative grid grid-cols-3 gap-1 mb-8 bg-gray-50 rounded-2xl p-1.5">
        {[
          { id: "card" as const, label: "Card", icon: CreditCard },
          { id: "transfer" as const, label: "Bank Transfer", icon: Landmark },
          { id: "mobile" as const, label: "Mobile Money", icon: Smartphone },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onMethodChange(id)}
            className="relative flex flex-col items-center gap-1.5 py-3 rounded-xl transition-colors z-10"
          >
            {method === id && (
              <motion.div
                layoutId="method-pill"
                className="absolute inset-0 bg-white rounded-xl shadow-sm -z-10"
                transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
              />
            )}
            <Icon className={`w-4 h-4 ${method === id ? "text-[#D62D88]" : "text-gray-400"}`} />
            <span className={`text-[11px] font-medium ${method === id ? "text-[#D62D88]" : "text-gray-500"}`}>
              {label}
            </span>
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {method === "card" && (
          <motion.div
            key="card-method"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {/* Live card preview */}
            <div className="mb-8" style={{ perspective: "1000px" }}>
              <motion.div
                animate={{ rotateY: cardFlipped ? 180 : 0 }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
                className="relative w-full max-w-sm mx-auto aspect-[1.586/1]"
                style={{ transformStyle: "preserve-3d" }}
              >
                {/* FRONT */}
                <div
                  className="absolute inset-0 rounded-2xl p-6 flex flex-col justify-between text-white overflow-hidden"
                  style={{
                    backfaceVisibility: "hidden",
                    background: "linear-gradient(135deg, #D62D88 0%, #7A1F5E 55%, #41122B 100%)",
                  }}
                >
                  <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-white/10" />
                  <div className="absolute -right-4 bottom-10 w-24 h-24 rounded-full bg-white/5" />

                  <div className="flex items-center justify-between relative">
                    <div className="w-10 h-7 rounded-md bg-gradient-to-br from-yellow-200 to-yellow-400 opacity-90" />
                    <span className="text-xs tracking-widest font-semibold opacity-80">SHE EMPOWER</span>
                  </div>

                  <div className="relative">
                    <p className="font-mono text-lg md:text-xl tracking-widest">
                      {cardNumber ? cardNumber.padEnd(19, "•") : "•••• •••• •••• ••••"}
                    </p>
                  </div>

                  <div className="flex items-end justify-between relative">
                    <div>
                      <p className="text-[9px] uppercase tracking-wider opacity-60 mb-0.5">Card Holder</p>
                      <p className="text-sm font-medium uppercase tracking-wide">
                        {cardName || "Your Name"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase tracking-wider opacity-60 mb-0.5">Expires</p>
                      <p className="text-sm font-medium">{cardExpiry || "MM/YY"}</p>
                    </div>
                  </div>
                </div>

                {/* BACK */}
                <div
                  className="absolute inset-0 rounded-2xl text-white overflow-hidden"
                  style={{
                    backfaceVisibility: "hidden",
                    transform: "rotateY(180deg)",
                    background: "linear-gradient(135deg, #41122B 0%, #7A1F5E 55%, #D62D88 100%)",
                  }}
                >
                  <div className="w-full h-11 bg-black/70 mt-6" />
                  <div className="px-6 mt-5 flex justify-end">
                    <div className="bg-white/90 text-black text-sm font-mono rounded px-3 py-1.5 tracking-widest">
                      {cardCvv.padEnd(3, "•")}
                    </div>
                  </div>
                  <p className="px-6 mt-4 text-[9px] text-white/50 leading-relaxed">
                    Preview card — no real card data is stored or transmitted.
                  </p>
                </div>
              </motion.div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="block mb-1.5 text-sm font-medium text-black">Card Number</label>
                <div className="relative">
                  <input
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="4242 4242 4242 4242"
                    className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-xl px-4 py-3 pr-12 font-mono tracking-wide transition-colors"
                  />
                  <CreditCard className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-300" />
                </div>
              </div>
              <div>
                <label className="block mb-1.5 text-sm font-medium text-black">Cardholder Name</label>
                <input
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  placeholder="As it appears on the card"
                  className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-xl px-4 py-3 transition-colors"
                />
              </div>
              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-black">Expiry</label>
                  <input
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(formatExpiry(e.target.value))}
                    placeholder="MM/YY"
                    className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-xl px-4 py-3 font-mono transition-colors"
                  />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium text-black">CVV</label>
                  <input
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value.replace(/[^0-9]/g, "").slice(0, 3))}
                    onFocus={() => setCardFlipped(true)}
                    onBlur={() => setCardFlipped(false)}
                    placeholder="•••"
                    className="w-full border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-none rounded-xl px-4 py-3 font-mono transition-colors"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {method === "transfer" && (
          <motion.div
            key="transfer-method"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-gray-50 border border-gray-100 p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-gray-100">
                <Landmark className="w-5 h-5 text-[#D62D88]" />
              </div>
              <p className="text-sm font-semibold text-black">Bank Transfer</p>
            </div>
            <p className="text-sm text-[#5D677C] leading-relaxed">
              A dedicated account number and reference code would be generated here for a
              one-time bank transfer, matching the flow already used for donations.
            </p>
          </motion.div>
        )}

        {method === "mobile" && (
          <motion.div
            key="mobile-method"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="rounded-2xl bg-gray-50 border border-gray-100 p-6"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center border border-gray-100">
                <Smartphone className="w-5 h-5 text-[#D62D88]" />
              </div>
              <p className="text-sm font-semibold text-black">Mobile Money</p>
            </div>
            <p className="text-sm text-[#5D677C] leading-relaxed">
              Provider selection (e.g. MTN, Airtel) and a phone prompt for payment
              authorization would appear here.
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Trust row */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs text-gray-400">
          <ShieldCheck className="w-4 h-4" />
          Preview only — no data collected
        </div>
        <div className="hidden sm:block w-px h-4 bg-gray-200" />
        <div className="flex items-center gap-2">
          {["Paystack", "Flutterwave", "PayPal"].map((p) => (
            <span
              key={p}
              className="text-[10px] font-semibold text-gray-400 border border-gray-200 rounded-full px-2.5 py-1"
            >
              {p}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
        <button
          type="button"
          onClick={() => !processing && onBack()}
          disabled={processing}
          className="inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-[#D62D88] transition-colors py-1 disabled:opacity-40 disabled:pointer-events-none"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>
        <Button
          onClick={onPay}
          disabled={processing}
          className="w-full sm:w-auto justify-center bg-[#D62D88] text-white hover:bg-[#D62D88]/90 rounded-full px-10 py-3.5 font-semibold flex items-center gap-2 shadow-lg shadow-pink-200 disabled:shadow-none disabled:opacity-70"
        >
          {processing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Processing…
            </>
          ) : (
            <>
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span className="whitespace-nowrap">Pay {amountLabel}</span>
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
