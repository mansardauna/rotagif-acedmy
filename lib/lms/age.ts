// The academy's age rules, the same as the server's (server/src/lib/age.js in the LMS repo). The server always checks
// again; these only let the forms say so straight away, before anything is sent.
export const MINIMUM_AGE = 10;
export const ADULT_AGE = 18;

export const PATHWAYS = [
  { id: "ignite", name: "She Ignite", min: 10, max: 12 },
  { id: "blossom", name: "She Blossom", min: 13, max: 15 },
  { id: "blaze", name: "She Blaze", min: 16, max: 18 },
  { id: "ascend", name: "She Ascend", min: 19, max: 40 },
] as const;
export type PathwayId = (typeof PATHWAYS)[number]["id"];

export function ageOn(date: string, now = new Date()) {
  const b = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(b.getTime())) return NaN;
  let age = now.getUTCFullYear() - b.getUTCFullYear();
  if (now.getUTCMonth() < b.getUTCMonth() || (now.getUTCMonth() === b.getUTCMonth() && now.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}

export const pathwayFor = (age: number) => PATHWAYS.find((p) => age >= p.min && age <= p.max) ?? null;

// Why this date of birth (and pathway) cannot join, or "" when it can.
export function ageProblem(date: string, pathway?: string) {
  if (!date) return "";
  const age = ageOn(date);
  if (Number.isNaN(age) || age > 100 || age < 0) return "Enter a real date of birth.";
  if (age < MINIMUM_AGE) return `Learners must be at least ${MINIMUM_AGE} years old to join ROTAGI Academy.`;
  const p = PATHWAYS.find((x) => x.id === pathway);
  if (p && (age < p.min || age > p.max)) return `${p.name} is for ages ${p.min} to ${p.max}. Choose the pathway for your age.`;
  return "";
}

export const today = () => new Date().toISOString().slice(0, 10);
