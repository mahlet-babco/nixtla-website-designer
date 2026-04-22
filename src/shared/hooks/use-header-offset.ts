"use client";

import { useState, useEffect } from "react";

let _dismissed = false;
const _listeners = new Set<() => void>();

export function dismissAnnouncementBar() {
  _dismissed = true;
  _listeners.forEach((fn) => fn());
}

function useIsDismissed() {
  const [dismissed, setDismissed] = useState(_dismissed);
  useEffect(() => {
    const update = () => setDismissed(true);
    _listeners.add(update);
    return () => {
      _listeners.delete(update);
    };
  }, []);
  return dismissed;
}

export function useAnnouncementBar() {
  const dismissed = useIsDismissed();
  return { dismissed, onDismiss: dismissAnnouncementBar };
}

export function useHeaderOffset(config?: {
  dismissed?: string;
  visible?: string;
}): string {
  const dismissed = useIsDismissed();
  const dismissedClass = config?.dismissed ?? "top-18 lg:top-20";
  const visibleClass = config?.visible ?? "top-30 md:top-26 lg:top-28";
  return dismissed ? dismissedClass : visibleClass;
}
