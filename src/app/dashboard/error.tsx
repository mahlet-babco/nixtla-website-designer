"use client";

import { useEffect } from "react";
import { track } from "@/shared/lib/analytics";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    track({
      event: "runtime_error",
      properties: {
        message: error.message,
        digest: error.digest ?? "",
        scope: "dashboard",
      },
    });
  }, [error]);

  return (
    <div className="empty-state">
      <SectionHeader
        title="Dashboard Error"
        description="Something went wrong loading this page. Please try again or contact support if the issue persists."
      >
        <Button variant="primary" onClick={reset} className="mt-2">
          Try again
        </Button>
      </SectionHeader>
    </div>
  );
}
