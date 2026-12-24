"use client";
import Preloader from "@/components/ui/Preloader";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import DonateFailed from "@/components/donate/DonateFailed";

function FailedContent() {
  const router = useRouter();
  const params = useSearchParams();

  const isCancelled = params.get("reason") === "cancelled";

  const handleReturn = () => {
    router.push("/donate");
  };

  return <DonateFailed onReturn={handleReturn} cancelled={isCancelled} />;
}

export default function FailedPage() {
  return (
    <Suspense
      fallback={
        <Preloader variant="page" />
      }
    >
      <FailedContent />
    </Suspense>
  );
}
