"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { to } from "@/lib/lms/nav";
import { siteSignIn, siteToken } from "@/lib/lms/site";
import { Notice } from "@/components/lms/ui";

// "Continue with your rotagif.com account" on the sign-in and sign-up pages, shown only when this browser is already
// signed in on rotagif.com (the sign-in form itself also accepts rotagif.com email and password).
export default function SiteSignIn() {
  const [hasToken, setHasToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHasToken(Boolean(siteToken())), []);

  async function go() {
    if (!siteToken()) return;
    setBusy(true); setError("");
    try {
      const r = await siteSignIn<{ mfaRequired: boolean }>();
      if ("needsProfile" in r) return location.assign(to("/join"));
      if (r.status === "pending_guardian") { setBusy(false); return setError("Waiting for your parent or guardian to give consent. You can come in once they say yes."); }
      location.assign(to("/dashboard"));
    } catch (e) {
      setError((e as Error).message); setBusy(false);
    }
  }

  if (!hasToken) return null;
  return (
    <div className="grid gap-3">
      {error && <Notice tone="error">{error}</Notice>}
      <button type="button" onClick={go} disabled={busy} className="flex min-h-12 items-center justify-center gap-3 rounded-xl border border-line bg-white px-4 font-semibold text-plum transition hover:border-brand/50 hover:bg-blush">
        <Image src="/lms/logo.png" alt="" width={20} height={21} />
        {busy ? "Signing you in…" : "Continue with your rotagif.com account"}
      </button>
      <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink/60"><span className="h-px flex-1 bg-line" />or sign in with your details<span className="h-px flex-1 bg-line" /></p>
    </div>
  );
}
