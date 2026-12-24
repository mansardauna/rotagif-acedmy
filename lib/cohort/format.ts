// Times are shown in the cohort's own time zone, with the zone named, so nobody guesses.
export const LAGOS = "Africa/Lagos";

export function when(d: string | Date | null | undefined, timeZone = LAGOS) {
  if (!d) return "";
  return new Date(d).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone, timeZoneName: "short" });
}

export function day(d: string | Date | null | undefined, timeZone = LAGOS) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone });
}

// Amounts are kept in the smallest unit (kobo), as the payment provider does.
export function money(minor: number, currency = "NGN") {
  return new Intl.NumberFormat("en-NG", { style: "currency", currency, minimumFractionDigits: 2 }).format(minor / 100);
}

export const label = (s: string) => s.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

export function formData(e: React.FormEvent<HTMLFormElement>) {
  return Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
}
