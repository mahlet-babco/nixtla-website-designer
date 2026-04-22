"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Loader2 } from "lucide-react";

interface EditKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updates: {
    name?: string;
    rateLimitMonth?: number;
    rateLimitMinute?: number;
  }) => Promise<void>;
  keyData: {
    id: string;
    name: string | null;
    rate_limit_month: number;
    rate_limit_minute: number;
  };
  teamLimitMonth?: number;
  teamLimitMinute?: number;
}

export function EditKeyDialog({
  open,
  onOpenChange,
  onSave,
  keyData,
  teamLimitMonth,
  teamLimitMinute,
}: EditKeyDialogProps) {
  const [name, setName] = useState("");
  const [limitMonth, setLimitMonth] = useState<string>("");
  const [limitMinute, setLimitMinute] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset form when dialog opens
  useEffect(() => {
    if (open && keyData) {
      setName(keyData.name ?? "");
      setLimitMonth(String(keyData.rate_limit_month));
      setLimitMinute(String(keyData.rate_limit_minute));
      setSaving(false);
      setError(null);
    }
  }, [open, keyData]);

  const validationError = useMemo(() => {
    const monthVal = limitMonth ? parseInt(limitMonth, 10) : undefined;
    const minuteVal = limitMinute ? parseInt(limitMinute, 10) : undefined;

    if (
      monthVal !== undefined &&
      !isNaN(monthVal) &&
      teamLimitMonth != null &&
      monthVal > teamLimitMonth
    ) {
      return `Monthly limit cannot exceed team limit (${teamLimitMonth.toLocaleString()}).`;
    }
    if (
      minuteVal !== undefined &&
      !isNaN(minuteVal) &&
      teamLimitMinute != null &&
      minuteVal > teamLimitMinute
    ) {
      return `Per-minute limit cannot exceed team limit (${teamLimitMinute.toLocaleString()}).`;
    }
    if (
      monthVal !== undefined &&
      minuteVal !== undefined &&
      !isNaN(monthVal) &&
      !isNaN(minuteVal) &&
      minuteVal > monthVal
    ) {
      return "Per-minute limit cannot exceed monthly limit.";
    }
    return null;
  }, [limitMonth, limitMinute, teamLimitMonth, teamLimitMinute]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Name is required.");
      return;
    }

    const monthVal = limitMonth ? parseInt(limitMonth, 10) : undefined;
    const minuteVal = limitMinute ? parseInt(limitMinute, 10) : undefined;

    if (monthVal !== undefined && (isNaN(monthVal) || monthVal < 0)) {
      setError("Monthly limit must be a non-negative integer.");
      return;
    }
    if (minuteVal !== undefined && (isNaN(minuteVal) || minuteVal < 0)) {
      setError("Per-minute limit must be a non-negative integer.");
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSave({
        name: trimmed,
        rateLimitMonth: monthVal,
        rateLimitMinute: minuteVal,
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update key.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle asChild>
            <h3 className="text-base leading-none font-semibold">
              Edit API Key
            </h3>
          </DialogTitle>
          <DialogDescription>
            Update the name or rate limits for this key.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="space-y-2">
            <label htmlFor="edit-key-name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="edit-key-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Production, Development, Testing…"
              className="sidebar-item"
              autoFocus
              disabled={saving}
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="edit-key-limit-month"
              className="text-sm font-medium"
            >
              Monthly request limit
            </label>
            <Input
              id="edit-key-limit-month"
              type="number"
              min={0}
              max={teamLimitMonth}
              value={limitMonth}
              onChange={(e) => setLimitMonth(e.target.value)}
              placeholder={
                teamLimitMonth
                  ? `Team default: ${teamLimitMonth.toLocaleString()}`
                  : "Unlimited"
              }
              className="sidebar-item"
              disabled={saving}
            />
            <p>
              {teamLimitMonth != null
                ? `Max: ${teamLimitMonth.toLocaleString()} (team limit).`
                : "Leave blank to use the team default."}
            </p>
          </div>
          <div className="space-y-2">
            <label
              htmlFor="edit-key-limit-minute"
              className="text-sm font-medium"
            >
              Requests per minute
            </label>
            <Input
              id="edit-key-limit-minute"
              type="number"
              min={0}
              max={teamLimitMinute}
              value={limitMinute}
              onChange={(e) => setLimitMinute(e.target.value)}
              placeholder={
                teamLimitMinute
                  ? `Team default: ${teamLimitMinute.toLocaleString()}`
                  : "Unlimited"
              }
              className="sidebar-item"
              disabled={saving}
            />
            <p>
              {teamLimitMinute != null
                ? `Max: ${teamLimitMinute.toLocaleString()} (team limit).`
                : "Leave blank to use the team default."}
            </p>
          </div>

          {(validationError || error) && (
            <p className="text-xs text-error">{validationError || error}</p>
          )}

          <Button
            onClick={handleSave}
            disabled={saving || !!validationError}
            className="w-full"
          >
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Changes"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
