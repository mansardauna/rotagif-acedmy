"use client";
import { api, ApiError } from "@/lib/lms/api";

// One sign-in for rotagif.com and the academy. rotagif.com keeps its sign-in token in this browser; the academy hands it
// to the academy server, which asks the rotagif.com API who it belongs to. The token itself is never stored by the academy.
const SKIP = "rotagi-academy-skip-site";

export const siteToken = () => (typeof window === "undefined" ? null : localStorage.getItem("accessToken"));
// After signing out of the academy, do not sign straight back in with rotagif.com until the person asks to.
export const skipSiteSignIn = () => sessionStorage.setItem(SKIP, "1");
export const allowSiteSignIn = () => sessionStorage.removeItem(SKIP);

type SignedIn<U> = { status: "active"; user: U } | { status: "pending_guardian" };

// Quietly signs in a rotagif.com account that already has an academy account. Never creates one.
export async function silentSiteSignIn<U>(): Promise<U | null> {
  const token = siteToken();
  if (!token || sessionStorage.getItem(SKIP)) return null;
  try {
    const r = await api<Partial<SignedIn<U>>>("/auth/site", "POST", { token, silent: true });
    return r.status === "active" && "user" in r ? (r.user as U) : null;
  } catch {
    return null;
  }
}

export type SiteProfile = { needsProfile: true; firstName: string; lastName: string; email: string; ageBracket: string | null; birthDateKnown?: boolean };

// The button on the sign-in page. A first visit comes back with what the academy still needs to know.
export async function siteSignIn<U>(extra: Record<string, unknown> = {}): Promise<SignedIn<U> | SiteProfile> {
  const token = siteToken();
  if (!token) throw new ApiError(401, "Sign in on rotagif.com first.");
  allowSiteSignIn();
  try {
    return await api<SignedIn<U>>("/auth/site", "POST", { token, ...extra });
  } catch (e) {
    if (e instanceof ApiError && e.status === 409 && e.body.needsProfile) return e.body as unknown as SiteProfile;
    throw e;
  }
}
