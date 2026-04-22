"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { captureError } from "@/shared/lib/analytics";
import SectionHeader from "@/shared/components/section-header/section-header";
import { Button } from "@/shared/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const pathname = usePathname();

  useEffect(() => {
    captureError(error, {
      digest: error.digest ?? "",
      path: pathname,
    });
  }, [error, pathname]);

  return (
    <html lang="en">
      <body className="bg-canvas text-ink">
        <div className="flex flex-col items-center justify-center py-40">
          <SectionHeader
            title="Something went wrong"
            as="h1"
            size="h3"
            description="We've been notified and are looking into it."
          />
          <Button
            variant="primary"
            size="standard"
            onClick={reset}
            data-track-event="cta_click"
            data-track-label="global_error_retry"
            data-track-section="error"
          >
            Try again
          </Button>
        </div>
      </body>
    </html>
  );
}
