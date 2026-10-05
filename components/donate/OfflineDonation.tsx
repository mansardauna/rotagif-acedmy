"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { BANK_ACCOUNTS, PROOF_OF_PAYMENT_EMAIL, BankAccount } from "@/data/bankAccounts";

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${label}`}
      className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 text-xs font-semibold text-gray-600 hover:border-pink-300 hover:text-[#D62D88] transition-colors"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function Row({ label, value, copyable }: { label: string; value: string; copyable?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-gray-100 last:border-b-0">
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-semibold text-black break-words">{value}</p>
      </div>
      {copyable && <CopyButton value={value} label={label} />}
    </div>
  );
}

function AccountCard({ account }: { account: BankAccount }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <p className="font-cal-sans text-lg text-[#D62D88] uppercase mb-2">{account.title}</p>
      <Row label="Bank" value={account.bankName} />
      <Row label="Account name" value={account.accountName} />
      <Row label="Account number" value={account.accountNumber} copyable />
      {account.swiftCode ? <Row label="SWIFT / BIC code" value={account.swiftCode} copyable /> : null}
    </div>
  );
}

// "Give offline": bank transfer details for donors who prefer not to pay
// online. Renders nothing until real account details are filled in
// (see data/bankAccounts.ts).
export default function OfflineDonation() {
  const accounts = BANK_ACCOUNTS.filter((a) => a.bankName && a.accountName && a.accountNumber);
  if (accounts.length === 0) return null;

  return (
    <div className="mt-16 flex justify-center px-4">
      <div className="w-full sm:w-[90%] md:w-[75%] lg:w-[60%] xl:w-[50%]">
        <div className="text-center mb-8">
          <h2 className="font-cal-sans text-2xl sm:text-3xl text-black uppercase leading-tight">
            Give offline
          </h2>
          <p className="text-gray-500 text-sm sm:text-base mt-3">
            Prefer to donate by bank transfer? Use the account that matches your currency.
          </p>
        </div>

        <div className={`grid gap-5 ${accounts.length > 1 ? "md:grid-cols-2" : ""}`}>
          {accounts.map((account) => (
            <AccountCard key={account.currency} account={account} />
          ))}
        </div>

        <p className="text-center text-sm text-gray-500 mt-6 leading-relaxed">
          After your transfer, please email your name and proof of payment to{" "}
          <a href={`mailto:${PROOF_OF_PAYMENT_EMAIL}`} className="font-semibold text-[#D62D88] underline underline-offset-2">
            {PROOF_OF_PAYMENT_EMAIL}
          </a>{" "}
          so we can acknowledge your gift.
        </p>
      </div>
    </div>
  );
}
