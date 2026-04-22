"use client";

import { useEffect, useState } from "react";
import { useCookieConsent } from "@/shared/context/cookie-consent-context";
import { Button } from "@/shared/components/ui/button";
import CustomSheet from "@/shared/components/ui/custom-sheet";

export default function CookieBanner() {
  const { consent, hydrated, accept, decline } = useCookieConsent();
  const [dismissed, setDismissed] = useState(false);

  // Re-open the banner when consent is reset (e.g. from footer "Cookie Settings")
  useEffect(() => {
    if (consent === null) setDismissed(false);
  }, [consent]);

  const visible = hydrated && consent === null && !dismissed;

  return (
    <CustomSheet
      open={visible}
      onOpenChange={(open) => {
        if (!open) setDismissed(true);
      }}
      className="top-auto bottom-0 sm:bottom-3 left-auto sm:right-3 translate-x-0 translate-y-0 w-full sm:w-[90vw] lg:w-[670px] xl:w-[770px]"
      hideClose
    >
      <div className="flex flex-col gap-6 py-10">
        <p className="text-sm text-ink-muted">
          We use cookies to improve your browsing experience, and personalized
          ads. By clicking &ldquo;Accept All Cookies&rdquo;, you agree to our
          cookie use. You can customize your settings by clicking
          &ldquo;Customize&rdquo;. For more details, see our{" "}
          <a
            href="https://nixtla.io/docs/about/privacy-notice"
            target="_blank"
            rel="noopener noreferrer"
            className="underline transition-opacity hover:opacity-70"
            data-track-event="external_link_clicked"
            data-track-label="cookie_banner_privacy_policy"
            data-track-section="cookie_banner"
          >
            Privacy Policy
          </a>
          .
        </p>

        <div className="flex flex-row gap-2 items-center justify-end">
          <Button
            variant="outline"
            onClick={decline}
            data-track-event="cookie_consent"
            data-track-label="declined"
            data-track-section="cookie_banner"
          >
            Reject All
          </Button>
          <Button
            onClick={accept}
            data-track-event="cookie_consent"
            data-track-label="accepted"
            data-track-section="cookie_banner"
          >
            Accept All Cookies
          </Button>
        </div>
      </div>
    </CustomSheet>
  );
}
