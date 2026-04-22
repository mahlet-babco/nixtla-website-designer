"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import React, { Suspense } from "react";
import { useCookieConsent } from "@/shared/context/cookie-consent-context";
import { awards, navigationFooter } from "@/shared/data/footer";
import FormHubspot from "@/modules/forms/form-hubspot";
import { dataFormNewsletter } from "@/shared/data/forms";
import { ThemeToggle } from "@/shared/components/theme-toggle/theme-toggle";
import APIStatusBadge from "@/shared/components/api-status/api-status";

const FooterInner = () => {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { reset: resetCookieConsent } = useCookieConsent();

  const handleWaitlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    params.set("waitlistSheet", "true");
    router.replace(`${pathname}?${params.toString()}`);
  };

  return (
    <footer className="relative z-10 bg-canvas">
      <FormHubspot config={dataFormNewsletter} />

      {/* Main footer content */}
      <div className="inner-padding py-[30px]">
        <div className="flex flex-col gap-12 lg:flex-row lg:gap-16">
          {/* Left: Logo + tagline + API status */}
          <div className="flex flex-col items-start justify-center gap-8 lg:w-2/5">
            <div className="w-46">
              <Link href="/">
                <Image
                  className="w-full h-auto dark:invert"
                  src="/img/logo/full-black.svg"
                  alt="Nixtla"
                  width={0}
                  height={0}
                  loading="lazy"
                />
              </Link>
            </div>

            <p className="eyebrow-sm max-w-xs text-ink-muted">
              Enterprise-grade support for the leading open source forecasting
              ecosystem.
            </p>

            <div className="max-w-xs">
              <APIStatusBadge />
            </div>
          </div>

          {/* Right: Navigation columns */}
          <nav
            className="flex flex-wrap gap-10 lg:w-3/5 lg:justify-end font-ui"
            aria-label="Footer navigation"
          >
            {navigationFooter.map((section) => (
              <ul key={section.title} className="flex flex-col gap-1">
                <li>
                  <p className="eyebrow-sm mb-1">{section.title}</p>
                </li>
                {section.links.map((link) => (
                  <li key={link.label}>
                    {link.isCookieSettings ? (
                      <button
                        type="button"
                        onClick={resetCookieConsent}
                        className="cursor-pointer eyebrow-sm text-ink-muted font-normal normal-case text-xs transition-opacity hover:text-ink"
                        data-track-event="cookie_consent"
                        data-track-label="cookie_settings_reset"
                        data-track-section="footer"
                      >
                        {link.label}
                      </button>
                    ) : link.isWaitlistLink ? (
                      <button
                        type="button"
                        onClick={handleWaitlistClick}
                        className="eyebrow-sm text-ink-muted text-xs transition-opacity hover:text-ink"
                        data-track-event="waitlist_opened"
                        data-track-label="footer_waitlist"
                        data-track-section="footer"
                      >
                        {link.label}
                      </button>
                    ) : (
                      <Link
                        href={link.href!}
                        {...(link.external
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        className="eyebrow-sm text-ink-muted transition-opacity hover:text-ink"
                        data-track-event={
                          link.external
                            ? "external_link_clicked"
                            : "footer_link_clicked"
                        }
                        data-track-label={link.label
                          .toLowerCase()
                          .replace(/\s+/g, "_")}
                        data-track-section="footer"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ))}
          </nav>
        </div>

        {/* Divider */}
        <div className="border-t mt-8" />

        {/* Bottom bar: Awards + Theme toggle */}
        <div className="flex items-center justify-between pt-6">
          <div className="flex items-center gap-4 flex-wrap">
            {awards.map((award) => (
              <Link
                key={award.alt}
                href={award.href}
                target="_blank"
                rel="noopener noreferrer"
                className="transition-opacity hover:text-ink"
                aria-label={award.alt}
                data-track-event="external_link_clicked"
                data-track-label={award.alt.toLowerCase().replace(/\s+/g, "_")}
                data-track-section="footer_awards"
              >
                <Image
                  src={award.src}
                  alt={award.alt}
                  className={award.className}
                  width={120}
                  height={52}
                  loading="lazy"
                />
              </Link>
            ))}
          </div>

          <ThemeToggle />
        </div>
      </div>
    </footer>
  );
};

const Footer = () => (
  <Suspense fallback={null}>
    <FooterInner />
  </Suspense>
);

export default Footer;
