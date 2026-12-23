"use client";
import Image from "next/image";
import { useEffect, useState } from "react";
import { to } from "@/lib/lms/nav";
import { siteSignIn, siteToken } from "@/lib/lms/site";
import { Notice } from "@/components/lms/ui";

// "Continue with rotagif.com" on the academy sign-in and sign-up pages. Someone not signed in on rotagif.com yet is sent
// to its sign-in page, which brings them back here afterwards.
export default function SiteSignIn() {
  const [hasToken, setHasToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHasToken(Boolean(siteToken())), []);

  async function go() {
    if (!siteToken()) return location.assign(`/login?next=${encodeURIComponent(to("/login?site=1"))}`);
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

  // Back from rotagif.com's sign-in page: carry on without another click.
  useEffect(() => {
    if (new URLSearchParams(location.search).get("site") !== "1" || !siteToken()) return;
    const t = setTimeout(go, 0);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="grid gap-3">
      {error && <Notice tone="error">{error}</Notice>}
      <button type="button" onClick={go} disabled={busy} className="flex min-h-12 items-center justify-center gap-3 rounded-xl border border-line bg-white px-4 font-semibold text-plum transition hover:border-brand/50 hover:bg-blush">
        <Image src="/lms/logo.png" alt="" width={20} height={21} />
        {busy ? "Signing you in…" : hasToken ? "Continue with your rotagif.com account" : "Sign in with your rotagif.com account"}
      </button>
      <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-ink/60"><span className="h-px flex-1 bg-line" />or use an academy account<span className="h-px flex-1 bg-line" /></p>
    </div>
  );
}
