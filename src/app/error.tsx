"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { track } from "@/shared/lib/analytics";
import { Button } from "@/shared/components/ui/button";
import SectionHeader from "@/shared/components/section-header/section-header";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
    track({
      event: "runtime_error",
      properties: {
        message: error.message,
        digest: error.digest ?? "",
        scope: "root",
      },
    });
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center py-40">
      <SectionHeader
        title="Something went wrong"
        as="h1"
        size="h3"
        description="We've been notified and are looking into it."
      >
        <Button variant="primary" onClick={reset}>
          Try again
        </Button>
      </SectionHeader>
    </div>
  );
}
