"use client";

import { useState } from "react";
import { Mail, Star, Receipt } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Progress } from "@/shared/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/shared/components/ui/sheet";

const CONTACT_SALES_URL =
  "https://meetings.hubspot.com/cristian-challu/enterprise-contact-us?utm_source=dashboard&utm_medium=pricing_page_cta";

// Mock plan data for UI preview
const PLAN = {
  name: "Enterprise Plan (Trial)",
  billingCycle: "monthly",
  nextBillingDate: "March 15, 2026",
  monthlyCost: 99,
  apiCallsUsed: 9,
  apiCallsMax: 1000,
  isTrial: true,
  trialEndDate: "March 15, 2026",
};

export default function PricingBillingPage() {
  const [billingHistoryOpen, setBillingHistoryOpen] = useState(false);

  const usagePercent =
    PLAN.apiCallsMax > 0
      ? Math.min((PLAN.apiCallsUsed / PLAN.apiCallsMax) * 100, 100)
      : 0;

  return (
    <>
      <div
        className="flex flex-col"
        style={{ padding: "15px 30px 20px 30px", minHeight: "calc(100vh - 40px)" }}
      >
        {/* Top content */}
        <div className="space-y-8">
          {/* Page header */}
          <div>
            <p className="eyebrow-sm text-ink-muted mb-[30px]">PRICING & BILLING</p>
            <h1
              className="font-dot-gothic leading-none"
              style={{ fontSize: "38px", marginBottom: "24px" }}
            >
              Pricing &amp; Billing
            </h1>
            <p className="text-sm text-ink-muted">
              Manage your TimeGPT billing and payment details here. View your
              payment methods, invoices, and plan details.
            </p>
          </div>

          {/* My Plan */}
          <div className="space-y-3">
            {/* Section header */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">My Plan</span>
              <Button
                size="sm"
                onClick={() => setBillingHistoryOpen(true)}
                data-track-event="cta_click"
                data-track-label="billing_history"
                data-track-section="pricing-billing"
              >
                BILLING HISTORY
              </Button>
            </div>
            {/* Black divider line */}
            <div style={{ height: "1px", backgroundColor: "#222121" }} />

            {/* Plan card — light gray 1px border */}
            <div
              className="flex overflow-hidden"
              style={{ width: "843px", border: "1px solid #e2dfd9" }}
            >
              {/* Left: illustration */}
              <div
                className="shrink-0 flex items-center justify-center"
                style={{
                  width: "180px",
                  minHeight: "160px",
                  backgroundImage: "url(/img/backgrounds/bg-carousel-1.webp)",
                  backgroundSize: "100% 100%",
                }}
              >
                <div
                  className="border border-white/30 bg-white/15 backdrop-blur-sm flex items-center justify-center"
                  style={{ width: "56px", height: "56px" }}
                >
                  <Star className="size-5 text-white/80" />
                </div>
              </div>

              {/* Right: plan details */}
              <div
                className="flex-1 flex flex-col justify-between"
                style={{ padding: "20px 24px" }}
              >
                {/* Top row: plan name + price */}
                <div className="flex items-start justify-between">
                  <div>
                    <h2
                      className="font-sans leading-tight mb-1"
                      style={{ fontSize: "30px" }}
                    >
                      {PLAN.name}
                    </h2>
                    <p className="text-ink-muted" style={{ fontSize: "11px" }}>
                      Billed {PLAN.billingCycle}: (next {PLAN.nextBillingDate})
                    </p>
                  </div>
                  <div className="text-right shrink-0 ml-8">
                    <p className="text-ink-muted mb-1" style={{ fontSize: "11px" }}>
                      Monthly Cost
                    </p>
                    <p className="font-dot-gothic leading-none" style={{ fontSize: "18px" }}>
                      ${PLAN.monthlyCost}
                    </p>
                  </div>
                </div>

                {/* Bottom: usage */}
                <div className="space-y-[8px]" style={{ marginTop: "16px" }}>
                  <p className="text-xs text-ink-muted">API Calls this month:</p>
                  <div style={{ border: "1px solid #e2dfd9" }}>
                    <Progress value={usagePercent} className="rounded-none h-[8px] border-0" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="eyebrow-sm text-ink-muted">
                      {Math.round(usagePercent)}% USED
                    </span>
                    <span className="eyebrow-sm text-ink">
                      {PLAN.apiCallsUsed.toLocaleString()}/
                      {PLAN.apiCallsMax.toLocaleString()} CALLS
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Trial notice */}
            {PLAN.isTrial && (
              <div style={{ width: "843px", lineHeight: "1.4" }}>
                <p className="text-ink-muted" style={{ fontSize: "14px" }}>
                  You are on a free trial of one of our plans. Please make a
                  payment by {PLAN.trialEndDate} to avoid API disruptions.{" "}
                  <a
                    href={CONTACT_SALES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink-muted underline-offset-2 hover:underline"
                    data-track-event="cta_click"
                    data-track-label="contact_us_trial"
                    data-track-section="pricing-billing"
                  >
                    Contact us to update your subscription.
                  </a>
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Need more? — pushed to bottom */}
        <div className="mt-auto pt-6 flex items-center justify-between border-t border-border">
          <div>
            <h3 className="font-medium mb-1" style={{ fontSize: "20px" }}>
              Need more?
            </h3>
            <p className="text-ink-muted" style={{ fontSize: "12px" }}>
              Upgrade your plan or contact our sales team for custom solutions.
            </p>
          </div>
          <Button
            size="sm"
            className="shrink-0 ml-8"
            onClick={() =>
              window.open(CONTACT_SALES_URL, "_blank", "noopener,noreferrer")
            }
            data-track-event="cta_click"
            data-track-label="contact_sales"
            data-track-section="pricing-billing"
          >
            <Mail className="size-4" />
            CONTACT SALES
          </Button>
        </div>
      </div>

      {/* Billing History Sheet */}
      <Sheet open={billingHistoryOpen} onOpenChange={setBillingHistoryOpen}>
        <SheetContent
          side="right"
          className="flex flex-col p-0 gap-0"
          style={{ width: "626px", maxWidth: "626px" }}
        >
          {/* Header */}
          <div style={{ padding: "48px 30px 24px 30px" }}>
            <SheetTitle asChild>
              <h2 className="font-dot-gothic leading-none" style={{ fontSize: "38px", marginBottom: "10px" }}>
                Billing History
              </h2>
            </SheetTitle>
            <SheetDescription className="text-sm text-ink-muted">
              View your past payments below.
            </SheetDescription>
          </div>

          {/* Billing History section */}
          <div className="flex-1 flex flex-col" style={{ padding: "0 30px" }}>
            {/* Sub-header row */}
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium">Billing History</span>
              <Button
                size="sm"
                data-track-event="cta_click"
                data-track-label="update_payment_info"
                data-track-section="billing-history"
              >
                UPDATE PAYMENT INFORMATION
              </Button>
            </div>
            {/* Black line below sub-header */}
            <div style={{ height: "1px", backgroundColor: "#222121" }} />

            {/* Table headers */}
            <div
              className="grid"
              style={{
                gridTemplateColumns: "1fr 1fr 1fr 1fr",
                height: "40px",
                alignItems: "center",
              }}
            >
              <span className="eyebrow-sm text-ink-muted">Invoice #</span>
              <span className="eyebrow-sm text-ink-muted">Amount</span>
              <span className="eyebrow-sm text-ink-muted">Status</span>
              <span className="eyebrow-sm text-ink-muted">Date</span>
            </div>
            {/* Black line above empty state banner */}
            <div style={{ height: "1px", backgroundColor: "#222121" }} />

            {/* Empty state banner */}
            <div
              className="relative overflow-hidden"
              style={{
                backgroundImage: "url(/img/backgrounds/bg-carousel-3.webp)",
                backgroundSize: "100% 100%",
                height: "140px",
              }}
            >
              <div
                className="absolute inset-0 flex items-center justify-between"
                style={{ paddingLeft: "32px", paddingRight: "32px" }}
              >
                <div>
                  <h3
                    className="font-semibold text-white drop-shadow-sm"
                    style={{ fontSize: "32px", marginBottom: "4px" }}
                  >
                    No Invoices Yet
                  </h3>
                  <p className="text-white/70 drop-shadow-sm" style={{ fontSize: "12px", maxWidth: "220px" }}>
                    You have not purchased any plans yet, when you do they will appear below.
                  </p>
                </div>
                <div
                  className="border border-white/30 bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0"
                  style={{ width: "56px", height: "56px" }}
                >
                  <Receipt className="size-5 text-white/70" />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-center" style={{ padding: "30px" }}>
            <p
              className="text-center text-ink-muted"
              style={{ width: "461px", fontSize: "13px", lineHeight: "1.5" }}
            >
              All payments made and managed through Stripe. If you have
              questions about billing information...
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
