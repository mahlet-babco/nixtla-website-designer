"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Key, Settings, Copy, Check } from "lucide-react";
import { useDashboardData } from "@/shared/context/dashboard-data-context";
import {
  CreateKeyDialog,
  DeleteKeyDialog,
  EditKeyDialog,
} from "@/modules/dashboard";
import { track } from "@/shared/lib/analytics";

function truncateKey(value: string): string {
  if (value.length <= 26) return value;
  return `${value.slice(0, 20)}...${value.slice(-6)}`;
}

const BANNER_IMAGES = {
  personal: "/img/backgrounds/bg-carousel-1.webp",
  team: "/img/backgrounds/bg-carousel-2.webp",
};

function EmptyKeyBanner({
  description,
  id,
  variant,
}: {
  description: string;
  id: string;
  variant: "personal" | "team";
}) {
  return (
    <div
      className="relative h-36 overflow-hidden"
      style={{
        backgroundImage: `url(${BANNER_IMAGES[variant]})`,
        backgroundSize: "100% 100%",
      }}
    >
      {/* Content */}
      <div className="absolute inset-0 flex items-center justify-between" style={{ paddingLeft: "49px", paddingRight: "49px" }}>
        <div>
          <h3 className="font-semibold text-white drop-shadow-sm" style={{ fontSize: "28px", marginBottom: "8px" }}>No Keys Yet</h3>
          <p className="text-sm text-white/70 drop-shadow-sm">{description}</p>
        </div>
        <div className="border border-white/30 bg-white/15 backdrop-blur-sm flex items-center justify-center" style={{ width: "78px", height: "67px" }}>
          <Key className="size-8 text-white/70" />
        </div>
      </div>
    </div>
  );
}

function KeyRow({
  apiKey,
  onEdit,
  lastUsed,
}: {
  apiKey: {
    id: string;
    name: string | null;
    value: string;
    rate_limit_month: number;
    rate_limit_minute: number;
  };
  onEdit: () => void;
  lastUsed?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(apiKey.value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="grid border-b last:border-b-0" style={{ gridTemplateColumns: "1fr 2fr 1fr auto", alignItems: "center", height: "46px", paddingLeft: "0", paddingRight: "0" }}>
      <span className="text-sm truncate pr-4">{apiKey.name ?? "—"}</span>
      <div className="flex items-center gap-2">
        <span className="font-dot-gothic font-normal text-ink-muted" style={{ fontSize: "14px" }}>{truncateKey(apiKey.value)}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="text-ink-muted hover:text-ink transition-colors shrink-0"
          aria-label="Copy API key"
        >
          {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
        </button>
      </div>
      <span className="text-sm text-ink-muted">{lastUsed ?? "Just now"}</span>
      <Button
        variant="ghost"
        size="icon"
        className="group"
        onClick={onEdit}
        aria-label={`Settings for key ${apiKey.name ?? truncateKey(apiKey.value)}`}
        data-track-event="key_edit_open"
        data-track-section="api-keys"
      >
        <Settings className="size-4 text-ink-muted group-hover:text-ink transition-colors" />
      </Button>
    </div>
  );
}

const DEV_BYPASS =
  process.env.NEXT_PUBLIC_DEV_BYPASS_AUTH === "true" ||
  process.env.NODE_ENV === "development";

const DEMO_PERSONAL_KEYS = [
  { id: "demo-1", name: "Production Key", value: "sk_test_a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6", rate_limit_month: 10000, rate_limit_minute: 200 },
  { id: "demo-2", name: "Development Key", value: "sk_test_z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4", rate_limit_month: 5000, rate_limit_minute: 100 },
  { id: "demo-3", name: "Analytics Pipeline", value: "sk_test_q1w2e3r4t5y6u7i8o9p0a1s2d3f4g5h6", rate_limit_month: 2000, rate_limit_minute: 50 },
];

const DEMO_TEAM_KEYS = [
  { id: "team-1", name: "Team Production", value: "sk_test_t1e2a3m4p5r6o7d8u9c0t1i2o3n4k5e6", rate_limit_month: 20000, rate_limit_minute: 500 },
  { id: "team-2", name: "Team Staging", value: "sk_test_t1e2a3m4s5t6a7g8i9n0g1k2e3y4x5y6", rate_limit_month: 10000, rate_limit_minute: 200 },
];

/** Returns a plausible-looking fake API key for dev preview. */
function fakeDemoKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const rand = (n: number) =>
    Array.from({ length: n }, () =>
      chars[Math.floor(Math.random() * chars.length)]
    ).join("");
  return `sk_test_${rand(8)}${rand(4)}${rand(4)}${rand(4)}${rand(12)}`;
}

export default function ApiKeysPage() {
  const {
    team,
    teamLoading,
    keys,
    keysLoading,
    createKey,
    updateKey,
    deleteKey,
  } = useDashboardData();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  // Dev bypass: local key list for UI preview (no real API)
  const [devKeys, setDevKeys] = useState<Array<{
    id: string;
    name: string | null;
    value: string;
    rate_limit_month: number;
    rate_limit_minute: number;
  }>>([]);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [keyToDelete, setKeyToDelete] = useState<{
    id: string;
    value: string;
  } | null>(null);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [keyToEdit, setKeyToEdit] = useState<{
    id: string;
    name: string | null;
    rate_limit_month: number;
    rate_limit_minute: number;
  } | null>(null);

  const loading = teamLoading || keysLoading;
  const displayKeys = demoMode ? DEMO_PERSONAL_KEYS : (DEV_BYPASS ? devKeys : keys);
  const displayTeamKeys = demoMode ? DEMO_TEAM_KEYS : [];
  const hasClampedRef = useRef(false);

  useEffect(() => {
    if (loading || hasClampedRef.current || !team) return;
    const teamMonth = team.rate_limit_month;
    const teamMinute = team.rate_limit_minute;
    if (teamMonth == null || teamMinute == null) return;
    hasClampedRef.current = true;
    const effectiveTeamMinute = Math.min(teamMinute, teamMonth);
    const keysToClamp = keys.filter((key) => {
      const clampedMonth = Math.min(key.rate_limit_month, teamMonth);
      const clampedMinute = Math.min(
        key.rate_limit_minute,
        effectiveTeamMinute,
        clampedMonth
      );
      return (
        clampedMonth !== key.rate_limit_month ||
        clampedMinute !== key.rate_limit_minute
      );
    });
    if (keysToClamp.length === 0) return;
    (async () => {
      for (const key of keysToClamp) {
        const clampedMonth = Math.min(key.rate_limit_month, teamMonth);
        const clampedMinute = Math.min(
          key.rate_limit_minute,
          effectiveTeamMinute,
          clampedMonth
        );
        try {
          await updateKey(key.id, {
            rateLimitMonth: clampedMonth,
            rateLimitMinute: clampedMinute,
          });
        } catch {
          // silently skip
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, team]);

  const handleCreateKey = async (
    name: string,
    rateLimitMonth?: number,
    rateLimitMinute?: number
  ): Promise<string | null> => {
    // Dev bypass — skip the real API and return a fake key for UI preview
    if (DEV_BYPASS) {
      await new Promise((r) => setTimeout(r, 600)); // brief loading feel
      const fakeKey = fakeDemoKey();
      setDevKeys((prev) => [
        ...prev,
        {
          id: `dev-${Date.now()}`,
          name,
          value: fakeKey,
          rate_limit_month: rateLimitMonth ?? 10000,
          rate_limit_minute: rateLimitMinute ?? 200,
        },
      ]);
      return fakeKey;
    }
    try {
      const result = await createKey(name, rateLimitMonth, rateLimitMinute);
      if (result) {
        track({ event: "key_created", properties: { team_id: team?.id } });
        return result.value;
      }
      return null;
    } catch (err) {
      throw err instanceof Error ? err : new Error("Failed to create key");
    }
  };

  const handleDeleteKey = (key: { id: string; value: string }) => {
    setKeyToDelete(key);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!keyToDelete) return;
    await deleteKey(keyToDelete.id);
    track({ event: "key_deleted", properties: { team_id: team?.id } });
  };

  const handleDeleteDialogChange = (open: boolean) => {
    setDeleteDialogOpen(open);
    if (!open) setKeyToDelete(null);
  };

  const handleEditKey = (key: {
    id: string;
    name: string | null;
    rate_limit_month: number;
    rate_limit_minute: number;
  }) => {
    setKeyToEdit(key);
    setEditDialogOpen(true);
  };

  const handleUpdateKey = async (updates: {
    name?: string;
    rateLimitMonth?: number;
    rateLimitMinute?: number;
  }) => {
    if (!keyToEdit) return;
    await updateKey(keyToEdit.id, updates);
    track({ event: "key_updated", properties: { team_id: team?.id } });
  };

  const handleEditDialogChange = (open: boolean) => {
    setEditDialogOpen(open);
    if (!open) setKeyToEdit(null);
  };

  return (
    <div className="space-y-10" style={{ padding: "15px 30px 30px 30px" }}>
      {/* Page header */}
      <div>
        <div className="flex items-center justify-between mb-[30px]">
          <p className="eyebrow-sm text-ink-muted">API KEYS</p>
          {process.env.NODE_ENV === "development" && (
            <button
              onClick={() => setDemoMode((d) => !d)}
              style={{
                fontFamily: "Supply",
                fontSize: "10px",
                letterSpacing: "0.05em",
                padding: "5px 10px",
                border: "1px solid",
                borderColor: demoMode ? "#222121" : "var(--border)",
                background: demoMode ? "#222121" : "transparent",
                color: demoMode ? "white" : "var(--muted-foreground)",
                cursor: "pointer",
              }}
            >
              DEMO {demoMode ? "ON" : "OFF"}
            </button>
          )}
        </div>
        <h1 className="font-dot-gothic leading-none" style={{ fontSize: "38px", marginBottom: "24px" }}>
          API Key Management
        </h1>
        <p className="text-sm text-ink-muted" style={{ marginBottom: "14px" }}>
          These are your API keys for TimeGPT. Manage your keys to get started
          with Nixtla.
        </p>
      </div>

      {/* Personal Keys */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium">Personal Keys</span>
            <Button
              onClick={() => setCreateDialogOpen(true)}
              disabled={loading}
              size="sm"
              className="shrink-0"
              data-track-event="cta_click"
              data-track-label="create_new_key"
              data-track-section="api-keys"
            >
              CREATE NEW KEY
            </Button>
          </div>
          <div className="h-px bg-border" />
        </div>

        {loading ? (
          <div>
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between border-b py-3 px-1"
              >
                <div className="flex flex-col gap-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
                <Skeleton className="h-8 w-16" />
              </div>
            ))}
          </div>
        ) : displayKeys.length === 0 ? (
          <EmptyKeyBanner
            id="empty-personal"
            variant="personal"
            description="Create your first key to start Nixtla."
          />
        ) : (
          <div>
            {/* Column headers */}
            <div className="grid border-b" style={{ gridTemplateColumns: "1fr 2fr 1fr auto", height: "40px", alignItems: "center" }}>
              <span className="eyebrow-sm text-ink-muted">Name</span>
              <span className="eyebrow-sm text-ink-muted">Key Value</span>
              <span className="eyebrow-sm text-ink-muted">Last Used</span>
              <span className="w-9" />
            </div>
            {displayKeys.map((key) => (
              <KeyRow
                key={key.id}
                apiKey={key}
                onEdit={() => handleEditKey(key)}
                lastUsed="2 min ago"
              />
            ))}
          </div>
        )}
      </div>

      {/* Team Keys */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium">Team Keys</span>
          </div>
          <div className="h-px bg-border" />
        </div>
        {displayTeamKeys.length === 0 ? (
          <EmptyKeyBanner
            id="empty-team"
            variant="team"
            description="Once your team creates keys, they will be displayed here."
          />
        ) : (
          <div>
            <div className="grid border-b" style={{ gridTemplateColumns: "1fr 2fr 1fr auto", height: "40px", alignItems: "center" }}>
              <span className="eyebrow-sm text-ink-muted">Name</span>
              <span className="eyebrow-sm text-ink-muted">Key Value</span>
              <span className="eyebrow-sm text-ink-muted">Last Used</span>
              <span className="w-9" />
            </div>
            {displayTeamKeys.map((key) => (
              <KeyRow
                key={key.id}
                apiKey={key}
                onEdit={() => {}}
                lastUsed="1 hour ago"
              />
            ))}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <CreateKeyDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreateKey={handleCreateKey}
        teamLimitMonth={team?.rate_limit_month}
        teamLimitMinute={team?.rate_limit_minute}
      />

      {keyToDelete && (
        <DeleteKeyDialog
          open={deleteDialogOpen}
          onOpenChange={handleDeleteDialogChange}
          onConfirm={confirmDelete}
          keyId={keyToDelete.id}
        />
      )}

      {keyToEdit && (
        <EditKeyDialog
          open={editDialogOpen}
          onOpenChange={handleEditDialogChange}
          onSave={handleUpdateKey}
          keyData={keyToEdit}
          teamLimitMonth={team?.rate_limit_month}
          teamLimitMinute={team?.rate_limit_minute}
        />
      )}
    </div>
  );
}
