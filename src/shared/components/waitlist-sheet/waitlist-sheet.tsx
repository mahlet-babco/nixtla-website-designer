"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import CustomSheet from "@/shared/components/ui/custom-sheet";
import FormHubspot from "@/modules/forms/form-hubspot";
import { dataFormGenAIWaitlist } from "@/shared/data/forms";

const WaitlistSheetInner = () => {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const shouldOpen = searchParams.get("waitlistSheet") === "true";
    setOpen(shouldOpen);
  }, [searchParams]);

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      const params = new URLSearchParams(searchParams.toString());
      params.delete("waitlistSheet");
      const newUrl = params.toString()
        ? `${pathname}?${params.toString()}`
        : pathname;
      window.history.replaceState(null, "", newUrl);
    }
  };

  return (
    <CustomSheet open={open} onOpenChange={handleOpenChange}>
      <FormHubspot config={dataFormGenAIWaitlist} />
    </CustomSheet>
  );
};

const WaitlistSheet = () => {
  return (
    <Suspense fallback={null}>
      <WaitlistSheetInner />
    </Suspense>
  );
};

export default WaitlistSheet;
