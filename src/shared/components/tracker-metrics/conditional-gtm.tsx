"use client";

import { useCookieConsent } from "@/shared/context/cookie-consent-context";
import { GoogleTagManager } from "@next/third-parties/google";

const GTM_ID = "GTM-TBJ64S3X";

export default function ConditionalGTM() {
  const { consent } = useCookieConsent();

  if (consent !== "accepted") return null;

  return <GoogleTagManager gtmId={GTM_ID} />;
}
