"use client";

import { Lock } from "lucide-react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { useIsNixtlaUser } from "@/shared/hooks/use-is-nixtla-user";
import { useDashboardData } from "@/shared/context/dashboard-data-context";
import { ForecastChat } from "@/modules/dashboard/forecast-chat/forecast-chat";

// ── Access denied ─────────────────────────────────────────────────────────

function AccessDenied() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-4 text-center px-4 p-4 sm:p-6">
      <div className="rounded-full bg-surface p-4">
        <Lock className="h-8 w-8 text-ink-muted" />
      </div>
      <div>
        <h2 className="text-lg font-semibold">Internal Tool</h2>
        <p className="text-ink-muted text-sm mt-1 max-w-xs">
          Forecast Chat is only available to Nixtla team members. Sign in with
          your @nixtla.io account to access this tool.
        </p>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────

export default function ForecastChatPage() {
  const isNixtlaUser = useIsNixtlaUser();
  const { team, teamLoading, keys, keysLoading, createKey } =
    useDashboardData();

  if (!isNixtlaUser) {
    return <AccessDenied />;
  }

  const loading = teamLoading || keysLoading;

  if (loading) {
    return <Skeleton className="flex-1" />;
  }

  const handleCreateKey = async (
    name: string
  ): Promise<{ id: string; value: string } | null> => {
    const result = await createKey(name);
    if (!result) return null;
    return { id: result.id, value: result.value };
  };

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <ForecastChat
        initialKeyId={keys[0]?.id ?? ""}
        apiKeys={keys}
        onCreateKey={handleCreateKey}
        teamId={team?.id}
      />
    </div>
  );
}
