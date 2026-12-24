"use client";

import type { ReactNode } from "react";

// App-wide providers. The academy and the cohort portal each manage their own data, so there is nothing to share here
// yet; this stays as the one place to add a provider later.
export default function Providers({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
