"use client";
import { SubmitHandler, useForm } from "react-hook-form";
import Button from "../ui/Button";
import { DonationDetailsInputs, RecurringInterval } from "@/types/donation";
import { getDonationConfig } from "@/lib/services/donation.service";
import { useState, useEffect, useMemo } from "react";
import { ChevronDown, Search } from "lucide-react";
import countriesData from "@/data/countries.json";

// A classic solid padlock (closed shackle, keyhole) for the security message.
function Padlock({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="4" y="10" width="16" height="12" rx="2.5" fill="currentColor" />
      <circle cx="12" cy="15.2" r="1.7" fill="#fff" />
      <rect x="11.1" y="15.8" width="1.8" height="3.4" rx="0.9" fill="#fff" />
    </svg>
  );
}

// Define the Country type based on our JSON structure
type Country = {
  id: string;
  name: string;
  code: string;
  flag: string;
  currency: string;
  symbol: string;
};

const COUNTRIES = countriesData as Country[];

// Suggested amounts are set in US dollars and shown in the donor's currency
// at the live exchange rate. $20 is the suggested minimum, but any amount can
// be typed in.
const SUGGESTED_MINIMUM_USD = 20;
const QUICK_AMOUNTS_USD = [20, 50, 100, 250];

// Round converted amounts to something readable: ₦30,254 -> ₦30,300.
function niceRound(n: number) {
  if (n >= 1000) return Math.round(n / 100) * 100;
  if (n >= 100) return Math.round(n / 10) * 10;
  return Math.round(n);
}

const INTERVAL_OPTIONS: { value: RecurringInterval; label: string; every: string }[] = [
  { value: "day", label: "Daily", every: "day" },
  { value: "week", label: "Weekly", every: "week" },
  { value: "month", label: "Monthly", every: "month" },
  { value: "quarter", label: "Quarterly", every: "quarter" },
  { value: "year", label: "Yearly", every: "year" },
];

type Props = {
  onNext: (data: DonationDetailsInputs) => void;
};

// The whole donation on one form: country and amount, donor details, and a
// single button that goes straight to secure payment.
const DonateDetails = ({ onNext }: Props) => {
  const [selectedCountry, setSelectedCountry] = useState<Country>(
    // US dollars are the default; donors in other countries pick theirs.
    COUNTRIES.find((c) => c.id === "US") || COUNTRIES[0],
  );
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [isLoadingRate, setIsLoadingRate] = useState(true);
  const [isAnonymous, setIsAnonymous] = useState(false);
  // Recurring giving is shown only when the server has it switched on.
  const [recurringEnabled, setRecurringEnabled] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [interval, setFrequency] = useState<RecurringInterval>("month");

  useEffect(() => {
    getDonationConfig()
      .then((res) => setRecurringEnabled(Boolean(res?.data?.recurringEnabled)))
      .catch(() => setRecurringEnabled(false));
  }, []);

  // PayPal isn't connected yet, and Flutterwave has since been enabled to
  // collect international payments directly — so there's no longer a choice
  // to present: NGN goes through Paystack, everything else through Flutterwave.
  const provider: "paystack" | "flutterwave" = selectedCountry.currency === "NGN" ? "paystack" : "flutterwave";
  const currency = selectedCountry.currency;
  const symbol = selectedCountry.symbol;

  // Filtered countries based on search
  const filteredCountries = useMemo(() => {
    if (!searchTerm) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.code.includes(searchTerm),
    );
  }, [searchTerm]);

  // Exchange rates are fetched once (NGN base) and used to turn the dollar
  // suggestions into any currency.
  useEffect(() => {
    const fetchRates = async () => {
      try {
        const res = await fetch(`https://open.er-api.com/v6/latest/NGN`);
        const data = await res.json();
        setRates(data && data.rates ? data.rates : null);
      } catch (error) {
        console.error("Failed to fetch exchange rates:", error);
        setRates(null);
      } finally {
        setIsLoadingRate(false);
      }
    };
    fetchRates();
  }, []);

  // How many units of the donor's currency equal one US dollar.
  const localPerUsd = useMemo(() => {
    if (currency === "USD") return 1;
    if (!rates || !rates.USD) return null;
    if (currency === "NGN") return 1 / rates.USD;
    return rates[currency] ? rates[currency] / rates.USD : null;
  }, [rates, currency]);

  const {
    handleSubmit,
    register,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DonationDetailsInputs>({
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      message: "",
      amount: "",
    },
  });

  const amountValue = watch("amount");
  const numericAmount = Number((amountValue || "").replace(/,/g, ""));

  const quickAmounts = useMemo(
    () =>
      localPerUsd
        ? QUICK_AMOUNTS_USD.map((usd) => ({
            usd,
            local: currency === "USD" ? usd : niceRound(usd * localPerUsd),
          }))
        : [],
    [localPerUsd, currency],
  );

  const suggestedMinimumLocal = localPerUsd ? niceRound(SUGGESTED_MINIMUM_USD * localPerUsd) : null;
  const belowSuggestedMinimum =
    numericAmount > 0 && localPerUsd !== null && numericAmount / localPerUsd < SUGGESTED_MINIMUM_USD * 0.98;

  const applyQuickAmount = (local: number) => {
    setValue("amount", local.toLocaleString("en-US"), { shouldValidate: true });
  };

  const onSubmit: SubmitHandler<DonationDetailsInputs> = (data) => {
    onNext({
      ...data,
      fullName: isAnonymous ? "Anonymous Donor" : data.fullName,
      currency,
      currencySymbol: symbol,
      provider,
      recurringInterval: recurringEnabled && isRecurring ? interval : undefined,
    });
  };

  const recurringActive = recurringEnabled && isRecurring;
  const intervalOption = INTERVAL_OPTIONS.find((o) => o.value === interval)!;
  const formattedAmount = numericAmount > 0 ? `${symbol}${amountValue}` : "—";

  return (
    <div className="flex justify-center items-start py-4 px-4">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="w-full sm:w-[90%] md:w-[75%] lg:w-[60%] xl:w-[50%] bg-white rounded-[28px] border border-gray-100 shadow-sm px-6 sm:px-10 py-9 sm:py-10 mx-auto"
      >
        {/* Security first: this is what a donor needs to see before typing anything */}
        <div className="mb-8 rounded-2xl bg-pink-50 border border-pink-100 p-5 flex gap-4 items-center">
          <Padlock className="w-10 h-10 text-[#D62D88] shrink-0" />
          <div>
            <p className="font-cal-sans text-xl sm:text-2xl text-[#D62D88] uppercase leading-tight">
              100% Secure Donation
            </p>
            <p className="text-sm text-gray-600 mt-1 leading-relaxed">
              Your payment is encrypted and handled by Paystack and Flutterwave. We never see or store your card details.
            </p>
          </div>
        </div>

        <div className="text-center pb-8">
          <h2 className="font-cal-sans text-3xl sm:text-4xl text-black uppercase leading-tight">
            Make a Donation
          </h2>
          <p className="text-gray-500 text-sm sm:text-base mt-3">
            Enter any amount, add your details, and go straight to secure payment.
          </p>
        </div>

        {/* Country — first, so the currency and phone code follow from it */}
        <div className="mb-8">
          <label className="block mb-3 font-semibold text-black">
            Where are you donating from? <span className="text-pink-500">*</span>
          </label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsCountryOpen(!isCountryOpen)}
              className="w-full flex items-center justify-between gap-3 border-2 border-[#D3D3D3] hover:border-pink-300 focus:border-[#D62D88] rounded-lg px-4 py-3 transition-colors"
            >
              <span className="flex items-center gap-3">
                <span className="w-7 h-5 relative flex-shrink-0 bg-gray-100 rounded-sm overflow-hidden border border-gray-200">
                  <img
                    src={`https://flagcdn.com/w40/${selectedCountry.id.toLowerCase()}.png`}
                    alt={`${selectedCountry.name} flag`}
                    className="w-full h-full object-cover"
                  />
                </span>
                <span className="text-black font-medium">{selectedCountry.name}</span>
                <span className="text-xs text-gray-400">
                  {currency} · {symbol}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 text-gray-500 transition-transform ${isCountryOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isCountryOpen && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-[300px] overflow-y-auto overflow-x-hidden flex flex-col">
                <div className="sticky top-0 bg-white p-2 border-b border-gray-100 flex items-center gap-2">
                  <Search className="w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Search country..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full bg-transparent outline-none text-sm py-1"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
                {filteredCountries.map((country) => (
                  <button
                    key={country.id}
                    type="button"
                    onClick={() => {
                      setSelectedCountry(country);
                      setIsCountryOpen(false);
                      setSearchTerm("");
                    }}
                    className="flex items-center gap-3 w-full px-4 py-3 hover:bg-pink-50 transition-colors text-left"
                  >
                    <div className="w-5 h-3.5 relative flex-shrink-0 bg-gray-100 rounded-sm overflow-hidden border border-gray-100">
                      <img
                        src={`https://flagcdn.com/w40/${country.id.toLowerCase()}.png`}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-sm font-medium truncate flex-1">
                      {country.name}
                    </span>
                    <span className="text-xs text-gray-400">
                      {country.code}
                    </span>
                  </button>
                ))}
                {filteredCountries.length === 0 && (
                  <div className="px-4 py-4 text-center text-gray-500 text-sm">
                    No countries found
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Amount: custom amount first, quick amounts below it */}
        <div className="mb-10">
          <label htmlFor="amount" className="block mb-3 font-semibold text-black">
            Donation Amount <span className="text-pink-500">*</span>
          </label>

          <div className="relative flex items-center">
            <span className="absolute left-4 text-gray-700 font-medium text-lg border-r pr-3 border-gray-300">
              {symbol}
            </span>
            <input
              id="amount"
              type="text"
              inputMode="decimal"
              placeholder="Enter any amount"
              {...register("amount", {
                required: "Amount is required",
                validate: (v) =>
                  Number((v || "").replace(/,/g, "")) > 0 || "Enter an amount greater than zero",
                onChange: (e) => {
                  let value = e.target.value.replace(/[^0-9.]/g, "");
                  if (!value) {
                    e.target.value = "";
                    return;
                  }
                  const parts = value.split(".");
                  if (parts.length > 2)
                    value = parts[0] + "." + parts.slice(1).join("");

                  const num = parts[0];
                  const formattedNum = num
                    ? Number(num).toLocaleString("en-US")
                    : "";
                  e.target.value =
                    parts.length > 1
                      ? `${formattedNum}.${parts[1]}`
                      : formattedNum;
                },
              })}
              className="w-full border-2 outline-0 border-[#D3D3D3] focus:border-[#D62D88] rounded-lg px-4 py-3.5 pl-16 text-lg transition-colors"
            />
          </div>
          {errors.amount && (
            <p className="text-red-500 text-sm mt-1">{errors.amount.message}</p>
          )}

          <p className="mt-2 text-sm text-gray-500">
            {isLoadingRate ? (
              <span className="animate-pulse">Loading rates…</span>
            ) : currency === "USD" ? (
              <>Suggested minimum donation: <strong className="text-black">${SUGGESTED_MINIMUM_USD}</strong></>
            ) : suggestedMinimumLocal ? (
              <>
                Suggested minimum donation: <strong className="text-black">${SUGGESTED_MINIMUM_USD}</strong>{" "}
                (about {symbol}{suggestedMinimumLocal.toLocaleString("en-US")})
              </>
            ) : (
              <>Suggested minimum donation: <strong className="text-black">${SUGGESTED_MINIMUM_USD}</strong> or the equivalent in {currency}</>
            )}
            . Any amount is welcome.
          </p>

          {quickAmounts.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {quickAmounts.map(({ usd, local }) => {
                const isSelected = numericAmount === local;
                return (
                  <button
                    key={usd}
                    type="button"
                    onClick={() => applyQuickAmount(local)}
                    className={`rounded-xl border-2 py-3 text-base font-semibold transition-colors ${
                      isSelected
                        ? "border-[#D62D88] bg-pink-50 text-[#D62D88]"
                        : "border-[#D3D3D3] text-black hover:border-pink-300"
                    }`}
                  >
                    {symbol}{local.toLocaleString("en-US")}
                  </button>
                );
              })}
            </div>
          )}

          {belowSuggestedMinimum && (
            <p className="mt-3 text-sm text-gray-500">
              Thank you. Every gift helps, even though it is below our suggested minimum.
            </p>
          )}
        </div>

        {/* Recurring gift */}
        {recurringEnabled && (
          <div className="mb-10 -mt-4 rounded-2xl border-2 border-[#D3D3D3] bg-gray-50 p-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isRecurring}
                onChange={(e) => setIsRecurring(e.target.checked)}
                className="w-5 h-5 accent-[#D62D88]"
              />
              <span className="text-sm sm:text-base text-black font-medium">
                Make this donation every
              </span>
              <select
                value={interval}
                onChange={(e) => setFrequency(e.target.value as RecurringInterval)}
                disabled={!isRecurring}
                aria-label="Donation frequency"
                className="border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-0 rounded-lg px-3 py-1.5 text-sm bg-white disabled:opacity-50"
              >
                {INTERVAL_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.every}
                  </option>
                ))}
              </select>
            </label>
            {isRecurring && (
              <p className="mt-3 text-xs text-gray-500 leading-relaxed">
                Recurring gifts are charged to your card automatically. You can change or cancel any time by
                emailing info@rotagif.com.
              </p>
            )}
          </div>
        )}

        {/* Your details */}
        <div className="border-t border-gray-100 pt-8 mb-10">
          <h3 className="font-semibold text-black mb-5">Your details</h3>

          <button
            type="button"
            onClick={() => setIsAnonymous((v) => !v)}
            className={`w-full flex items-center justify-between gap-4 rounded-2xl border-2 px-4 py-3.5 mb-6 text-left transition-colors ${
              isAnonymous ? "border-[#D62D88] bg-pink-50" : "border-[#D3D3D3] bg-gray-50 hover:border-pink-300"
            }`}
          >
            <div>
              <p className="text-sm font-semibold text-black">Donate anonymously</p>
              <p className="text-xs text-gray-500 mt-0.5">
                Your name won&apos;t be shown — recorded as &quot;Anonymous Donor&quot;
              </p>
            </div>
            <span
              role="switch"
              aria-checked={isAnonymous}
              className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${
                isAnonymous ? "bg-[#D62D88]" : "bg-gray-300"
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
                  isAnonymous ? "translate-x-5" : ""
                }`}
              />
            </span>
          </button>

          {!isAnonymous && (
            <div className="mb-6">
              <label htmlFor="fullName" className="block mb-1.5 text-sm font-medium text-black">
                Full Name
              </label>
              <input
                id="fullName"
                {...register("fullName", { required: !isAnonymous && "Full name is required" })}
                placeholder="Enter your full name"
                className="w-full outline-0 border-2 border-[#D3D3D3] focus:border-[#D62D88] rounded-lg px-4 py-2.5 transition-colors"
              />
              {errors.fullName && (
                <p className="text-red-500 text-sm mt-1">{errors.fullName.message}</p>
              )}
            </div>
          )}

          <div className="mb-6">
            <label htmlFor="email" className="block mb-1.5 text-sm font-medium text-black">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                  message: "Invalid email address",
                },
              })}
              placeholder="youremail@example.com"
              className="w-full outline-0 border-2 border-[#D3D3D3] focus:border-[#D62D88] rounded-lg px-4 py-2.5 transition-colors"
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
            )}
          </div>

          <div className="mb-6">
            <label htmlFor="phone" className="block mb-1.5 text-sm font-medium text-black">
              Phone Number <span className="text-pink-500">*</span>
            </label>
            <div className="flex items-center border-2 border-[#D3D3D3] rounded-lg focus-within:border-[#D62D88] transition-colors">
              {/* Dialing code follows the country picked above */}
              <div className="flex items-center gap-1.5 px-3 py-2.5 bg-gray-50 border-r border-[#D3D3D3] rounded-l-md">
                <div className="w-6 h-4 relative flex-shrink-0 bg-gray-100 rounded-sm overflow-hidden border border-gray-200">
                  <img
                    src={`https://flagcdn.com/w40/${selectedCountry.id.toLowerCase()}.png`}
                    alt={`${selectedCountry.name} flag`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="text-sm text-gray-500 font-medium">{selectedCountry.code}</span>
              </div>

              <input
                id="phone"
                type="tel"
                {...register("phone", { required: "Phone is required" })}
                placeholder="9078675431"
                className="w-full outline-0 px-4 py-2.5"
              />
            </div>
            {errors.phone && (
              <p className="text-red-500 text-sm mt-1">{errors.phone.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="message" className="block mb-1.5 text-sm font-medium text-black">
              Optional Message
            </label>
            <textarea
              id="message"
              {...register("message")}
              placeholder="Share why you are supporting this cause (optional)"
              className="w-full h-24 border-2 border-[#D3D3D3] focus:border-[#D62D88] outline-0 rounded-lg px-4 py-2.5 resize-none transition-colors"
            />
          </div>
        </div>

        {/* Pay */}
        <div className="border-t border-gray-100 pt-8">
          <div className="mb-6 rounded-2xl border border-gray-200 overflow-hidden">
            <div className="bg-gray-50 px-5 py-3 border-b border-gray-200">
              <p className="text-sm text-gray-500">Here&apos;s what you&apos;re about to donate:</p>
              <h3 className="font-semibold text-black">Donation Summary</h3>
            </div>
            <dl className="px-5 py-4 text-sm space-y-2">
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Donation amount</dt>
                <dd className="font-medium text-black">{formattedAmount}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Giving frequency</dt>
                <dd className="font-medium text-black">
                  {recurringActive ? `Every ${intervalOption.every}` : "One time"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-gray-500">Paid with</dt>
                <dd className="font-medium text-black">{provider === "paystack" ? "Paystack" : "Flutterwave"}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-gray-100 pt-3 text-base">
                <dt className="font-semibold text-black">
                  {recurringActive ? `Total, charged every ${intervalOption.every}` : "Total donation"}
                </dt>
                <dd className="font-bold text-[#D62D88]">{formattedAmount}</dd>
              </div>
            </dl>
          </div>

          <p className="text-sm text-gray-500 mb-4">
            You will pay securely with{" "}
            <strong className="text-black">{provider === "paystack" ? "Paystack" : "Flutterwave"}</strong>
            {recurringActive
              ? " (card only, so future gifts can be charged automatically)."
              : provider === "paystack"
                ? " (card, bank transfer or USSD)."
                : " (card, Apple Pay or Google Pay)."}
          </p>

          <Button
            withArrow
            type="submit"
            className="w-full justify-center py-4 rounded-full font-bold bg-[#D62D88] hover:bg-[#D62D88]/90 shadow-lg shadow-pink-200"
          >
            {amountValue
              ? `Donate ${symbol}${amountValue}${recurringActive ? ` every ${intervalOption.every}` : ""}`
              : "Proceed to Payment"}
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-center text-sm font-semibold text-[#D62D88] mt-4">
            <Padlock className="w-4 h-4" />
            100% Secure Donation
          </p>
          <p className="text-center text-xs text-gray-400 mt-2">
            By proceeding, you agree to our terms and conditions
          </p>
        </div>
      </form>
    </div>
  );
};

export default DonateDetails;
