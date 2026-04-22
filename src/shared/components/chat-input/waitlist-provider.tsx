"use client";

import { useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import type { WaitlistProviderProps } from "./types";

const WaitlistProvider = ({ waitlistRef }: WaitlistProviderProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    waitlistRef.current = () => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("waitlistSheet", "true");
      router.replace(`${pathname}?${params.toString()}`);
    };
  }, [waitlistRef, router, pathname, searchParams]);

  return null;
};

export default WaitlistProvider;
