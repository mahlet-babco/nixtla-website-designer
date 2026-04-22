"use client";

import { useEffect } from "react";
import { track } from "@/shared/lib/analytics";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";

export default function AdminError({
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
        scope: "admin",
      },
    });
  }, [error]);

  return (
    <div className="empty-state">
      <SectionHeader
        title="Admin Error"
        description="An error occurred in the admin panel. This has been logged."
      >
        <Button variant="outline" onClick={reset} className="mt-2">
          Try again
        </Button>
      </SectionHeader>
    </div>
  );
}
