import { useEffect, useState } from "react";

type StatusData = { indicator: string; description: string };

const FALLBACK_STATUS: StatusData = {
  indicator: "major",
  description: "Status Unavailable",
};

export function useAPIStatus() {
  const [status, setStatus] = useState<StatusData | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch("/api/status", {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`Bad response: ${response.status}`);
        const data = await response.json();
        setStatus(data?.status ?? FALLBACK_STATUS);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Failed to fetch API status:", error);
        setStatus(FALLBACK_STATUS);
      }
    }

    load();
    return () => controller.abort();
  }, []);

  return status;
}
