"use client";
import { useState } from "react";
import DonateDetails from "./DonateDetails";
import OfflineDonation from "./OfflineDonation";
import Loader from "../globalComp/Loader";
import { initDonation } from "@/lib/services/donation.service";

import {
  DonationData,
  DonationDetailsInputs,
} from "@/types/donation";

// The donation form at the bottom of /donate. One submit starts the payment
// and sends the donor to the gateway; there are no further steps.
const DonateTransform = () => {
  const [paymentStatus, setPaymentStatus] = useState<
    "idle" | "loading" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleDonate = async (details: DonationDetailsInputs) => {
    const formData = details as DonationData;

    setPaymentStatus("loading");
    setErrorMessage(null);

    try {
      // Parse amount string to number, removing commas if present
      const amountValue = parseFloat(formData.amount.replace(/,/g, ""));
      if (Number.isNaN(amountValue) || amountValue <= 0) {
        throw new Error("Please enter a valid donation amount.");
      }

      const provider = formData.provider || "paystack";
      const callbackUrl = `${window.location.origin}/donate/success?provider=${provider}`;

      // Initialize donation with backend
      const initResponse = await initDonation({
        email: formData.email,
        amount: amountValue,
        currency: formData.currency || "NGN",
        name: formData.fullName,
        callback_url: callbackUrl,
        provider: provider,
        ...(formData.recurringInterval
          ? { recurring: { interval: formData.recurringInterval } }
          : {}),
      });

      if (!initResponse.success || !initResponse.data) {
        throw new Error(
          initResponse.message || "Failed to initialize donation",
        );
      }

      const { reference, authorizationUrl, approvalUrl } = initResponse.data;

      // Store reference for PayPal capture or general fallback
      if (typeof window !== "undefined") {
        sessionStorage.setItem("donation_reference", reference);
      }

      const redirectUrl = authorizationUrl || approvalUrl;

      if (!redirectUrl) {
        throw new Error("No redirect URL returned from payment gateway");
      }

      // Use location.assign for a more standard redirect
      window.location.assign(redirectUrl);
    } catch (error) {
      console.error("Payment error:", error);
      const errorMsg =
        error instanceof Error ? error.message : "Payment processing failed";
      setErrorMessage(errorMsg);
      setPaymentStatus("error");
    }
  };

  return (
    <section id="donate-form" className="scroll-mt-24 w-full bg-primary py-10 md:py-20">
      {/* LOADING */}
      {paymentStatus === "loading" && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm pointer-events-auto">
          <Loader />
        </div>
      )}

      {/* ERROR STATE */}
      {paymentStatus === "error" && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm pointer-events-auto">
          <div className="bg-white rounded-lg p-6 max-w-sm text-center">
            <h3 className="text-lg font-semibold text-red-600 mb-2">
              Payment Failed
            </h3>
            <p className="text-gray-600 mb-4">
              {errorMessage || "An error occurred during payment processing"}
            </p>
            <button
              onClick={() => {
                setPaymentStatus("idle");
                setErrorMessage(null);
              }}
              className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Kept mounted while loading or on error, so nothing the donor typed is lost */}
      <DonateDetails onNext={handleDonate} />

      <OfflineDonation />
    </section>
  );
};

export default DonateTransform;
