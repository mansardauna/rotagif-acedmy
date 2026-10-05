// Bank details shown in the "Give offline" section of /donate.
//
// Fill in each account with the organization's real details. A card only
// appears on the page once its bank name, account name and account number are
// all set, so leaving an account blank hides it, and leaving both blank hides
// the whole section.

export type BankAccount = {
  currency: "NGN" | "USD";
  title: string;
  bankName: string;
  accountName: string;
  accountNumber: string;
  swiftCode?: string;
};

export const BANK_ACCOUNTS: BankAccount[] = [
  {
    currency: "NGN",
    title: "Naira account",
    bankName: "Fidelity Bank",
    accountName: "Reaching Out to African Girls Initiative",
    accountNumber: "5600167613",
  },
  {
    currency: "USD",
    title: "US Dollar account",
    bankName: "Fidelity Bank",
    accountName: "Reaching Out to African Girls Initiative",
    accountNumber: "5250320660",
    swiftCode: "FIDTNGLA",
  },
];

// Where donors send proof of payment after an offline transfer.
export const PROOF_OF_PAYMENT_EMAIL = "info@rotagif.com";
