"use client";

import { useState, useEffect } from "react";
import { Input } from "@/shared/components/ui/input";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import {
  Loader2,
  Save,
  ChevronDown,
  ChevronUp,
  CalendarClock,
  X,
} from "lucide-react";
import { track } from "@/shared/lib/analytics";
import type { UserRow } from "./users-table";
import { getAccessToken } from "@/shared/lib/admin-utils";

interface RateLimitFormProps {
  user: UserRow;
  onSaved?: () => void;
}

export function RateLimitForm({ user, onSaved }: RateLimitFormProps) {
  const [rateLimitMonth, setRateLimitMonth] = useState(0);
  const [rateLimitMinute, setRateLimitMinute] = useState(200);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  // Auto-expiry fields
  const [showAutoExpiry, setShowAutoExpiry] = useState(false);
  const [tempLimit, setTempLimit] = useState(10000);
  const [revertLimit, setRevertLimit] = useState(0);
  const [expiresAt, setExpiresAt] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 1);
    return d.toISOString().slice(0, 16); // "YYYY-MM-DDTHH:MM" for datetime-local
  });
  const [savingOverride, setSavingOverride] = useState(false);

  // Active overrides
  const [activeOverrides, setActiveOverrides] = useState<
    Array<{
      id: string;
      temporary_limit: number;
      revert_limit: number;
      expires_at: string;
    }>
  >([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    setRateLimitMonth(user.team?.rateLimitMonth ?? 0);
    setRateLimitMinute(user.team?.rateLimitMinute ?? 200);
    setMessage(null);
    setShowAutoExpiry(false);
    fetchOverrides();
  }, [user.id]);

  const fetchOverrides = async () => {
    if (!user.team?.teamId) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/admin/users/${user.id}/rate-limits/overrides`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (res.ok) {
        const data = await res.json();
        setActiveOverrides(data.overrides || []);
      }
    } catch {
      // Silently fail — not critical
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch(`/api/admin/users/${user.id}/rate-limits`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rateLimitMonth, rateLimitMinute }),
      });
      if (!res.ok) throw new Error("Failed to save");
      const data = await res.json();
      // Update local state from server response to prevent stale-prop resets
      if (data.rateLimitMonth != null) setRateLimitMonth(data.rateLimitMonth);
      if (data.rateLimitMinute != null)
        setRateLimitMinute(data.rateLimitMinute);
      track({
        event: "rate_limit_changed",
        properties: {
          user_id: user.id,
          new_month: rateLimitMonth,
          new_minute: rateLimitMinute,
        },
      });
      setMessage({ text: "Rate limits updated", type: "success" });
      onSaved?.();
    } catch {
      setMessage({ text: "Failed to save rate limits", type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverride = async () => {
    if (!expiresAt) return;
    setSavingOverride(true);
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch(
        `/api/admin/users/${user.id}/rate-limits/overrides`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            temporaryLimit: tempLimit,
            revertLimit,
            expiresAt: new Date(expiresAt).toISOString(),
          }),
        }
      );
      if (!res.ok) throw new Error("Failed to save");
      track({
        event: "override_scheduled",
        properties: {
          user_id: user.id,
          temp_limit: tempLimit,
          revert_limit: revertLimit,
          expires_at: expiresAt,
        },
      });
      setMessage({ text: "Temporary override scheduled", type: "success" });
      setShowAutoExpiry(false);
      setRateLimitMonth(tempLimit);
      fetchOverrides();
      onSaved?.();
    } catch {
      setMessage({ text: "Failed to schedule override", type: "error" });
    } finally {
      setSavingOverride(false);
    }
  };

  const handleCancelOverride = async (overrideId: string) => {
    setCancellingId(overrideId);
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");
      const res = await fetch(
        `/api/admin/users/${user.id}/rate-limits/overrides?overrideId=${overrideId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to cancel override");
      }
      track({
        event: "override_cancelled",
        properties: { user_id: user.id, override_id: overrideId },
      });
      setMessage({
        text: "Override cancelled — limit reverted",
        type: "success",
      });
      fetchOverrides();
      onSaved?.();
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : "Failed to cancel override",
        type: "error",
      });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Usage Limits</h3>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="rate-limit-month">Monthly API Calls</Label>
            <Input
              id="rate-limit-month"
              type="number"
              min={0}
              value={rateLimitMonth}
              onChange={(e) => setRateLimitMonth(parseInt(e.target.value) || 0)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="rate-limit-minute">Requests per Minute</Label>
            <Input
              id="rate-limit-minute"
              type="number"
              min={0}
              value={rateLimitMinute}
              onChange={(e) =>
                setRateLimitMinute(parseInt(e.target.value) || 0)
              }
            />
          </div>
        </div>

        <Button onClick={handleSave} disabled={saving} size="sm">
          {saving ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Save Limits
        </Button>
      </div>

      {/* Active overrides */}
      {activeOverrides.length > 0 && (
        <div className="border p-4 space-y-3">
          <h4 className="text-sm font-medium flex items-center gap-2">
            <CalendarClock className="h-4 w-4" />
            Scheduled Changes
          </h4>
          {activeOverrides.map((ov) => (
            <div
              key={ov.id}
              className="flex items-center justify-between gap-4 text-sm text-ink-muted"
            >
              <span>
                On{" "}
                <span className="font-medium text-ink">
                  {new Date(ov.expires_at).toLocaleDateString()}
                </span>{" "}
                limit will change from{" "}
                <span className="font-medium text-ink">
                  {ov.temporary_limit.toLocaleString()}
                </span>{" "}
                to{" "}
                <span className="font-medium text-ink">
                  {ov.revert_limit.toLocaleString()}
                </span>
                /month
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCancelOverride(ov.id)}
                disabled={cancellingId === ov.id}
                className="shrink-0 text-error hover:text-error hover:bg-error/10 h-7 px-2"
              >
                {cancellingId === ov.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <X className="h-3.5 w-3.5 mr-1" />
                    Remove
                  </>
                )}
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Auto-expiry section */}
      <div className="border-t pt-4">
        <button
          onClick={() => setShowAutoExpiry(!showAutoExpiry)}
          className="flex items-center gap-2 text-sm font-medium hover:text-ink-muted text-ink transition-colors cursor-pointer"
        >
          {showAutoExpiry ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
          Schedule Temporary Override
        </button>

        {showAutoExpiry && (
          <div className="mt-4 space-y-4 rounded-md border p-4">
            <p className="text-sm">
              Temporarily change the monthly limit and automatically revert it
              on a specific date.
            </p>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="temp-limit">Temporary Limit</Label>
                <Input
                  id="temp-limit"
                  type="number"
                  min={0}
                  value={tempLimit}
                  onChange={(e) => setTempLimit(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="revert-limit">Revert To</Label>
                <Input
                  id="revert-limit"
                  type="number"
                  min={0}
                  value={revertLimit}
                  onChange={(e) =>
                    setRevertLimit(parseInt(e.target.value) || 0)
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expires-at">Until Date & Time</Label>
                <Input
                  id="expires-at"
                  type="datetime-local"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  min={new Date().toISOString().slice(0, 16)}
                />
                <p>
                  Timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}
                </p>
              </div>
            </div>

            {tempLimit > 0 && expiresAt && (
              <p className="text-sm p-3 rounded-md">
                Set to <strong>{tempLimit.toLocaleString()}</strong> calls/month
                until <strong>{new Date(expiresAt).toLocaleString()}</strong>{" "}
                <span className="text-ink-muted">
                  ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                </span>
                , then revert to <strong>{revertLimit.toLocaleString()}</strong>
              </p>
            )}

            <Button
              onClick={handleSaveOverride}
              disabled={savingOverride || !expiresAt}
              size="sm"
              variant="outline"
            >
              {savingOverride ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <CalendarClock className="mr-2 h-4 w-4" />
              )}
              Schedule Override
            </Button>
          </div>
        )}
      </div>

      {/* Status message */}
      {message && (
        <p
          className={`text-sm ${message.type === "success" ? "text-success" : "text-error"}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
