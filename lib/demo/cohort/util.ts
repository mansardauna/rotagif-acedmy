// Small pure helpers shared by the seed and the routes (no access to the stored data here).

export const DAY = 24 * 3600 * 1000;
export const ADULT_AGE = 18;
export const POLICY_VERSION = "2025-01";

// A date `n` days from now (fractions allowed), as an ISO string.
export const days = (n: number) => new Date(Date.now() + n * DAY).toISOString();
// A day `n` days from today at an hour in UTC (Lagos is UTC+1, so 16 is 5pm in Lagos).
export const at = (n: number, hourUtc: number, minute = 0) => {
  const d = new Date(Date.now() + n * DAY);
  d.setUTCHours(hourUtc, minute, 0, 0);
  return d.toISOString();
};
export const ms = (d: string | null | undefined) => (d ? Date.parse(d) : NaN);

export function ageOn(birthDate: string, when: Date = new Date()) {
  const b = new Date(birthDate);
  let age = when.getUTCFullYear() - b.getUTCFullYear();
  if (when.getUTCMonth() < b.getUTCMonth() || (when.getUTCMonth() === b.getUTCMonth() && when.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}
// A birth date that makes someone `years` old today.
export const bornYearsAgo = (years: number, extraDays = 40) => new Date(Date.now() - (years * 365.25 + extraDays) * DAY).toISOString();

export const nameKey = (first: string, last: string) =>
  `${first} ${last}`.normalize("NFKD").replace(/[^\p{L}\p{N} ]/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

const CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const code = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => CODE[b % CODE.length]).join("");
export const hex = (bytes: number) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
export const randomToken = () => hex(24);

export const money = (minor: number, currency: string) => `${currency} ${(minor / 100).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
