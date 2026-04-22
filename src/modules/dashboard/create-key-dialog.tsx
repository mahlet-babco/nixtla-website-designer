"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Copy, Check, Loader2, Key } from "lucide-react";

type Phase = "form" | "loading" | "done";

interface CreateKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateKey: (
    name: string,
    rateLimitMonth?: number,
    rateLimitMinute?: number
  ) => Promise<string | null>;
  teamLimitMonth?: number;
  teamLimitMinute?: number;
}


export function CreateKeyDialog({
  open,
  onOpenChange,
  onCreateKey,
  teamLimitMonth,
  teamLimitMinute,
}: CreateKeyDialogProps) {
  const [phase, setPhase] = useState<Phase>("form");
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [keyValue, setKeyValue] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [limitMonth, setLimitMonth] = useState<string>("");
  const [limitMinute, setLimitMinute] = useState<string>("");

  useEffect(() => {
    if (open) {
      setPhase("form");
      setName("");
      setNameError(null);
      setKeyValue(null);
      setCopied(false);
      setLimitMonth("");
      setLimitMinute("");
    }
  }, [open]);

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

  const handleCreate = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("Please enter a name for this key.");
      return;
    }
    setNameError(null);
    setPhase("loading");
    try {
      const monthVal = limitMonth ? parseInt(limitMonth, 10) : undefined;
      const minuteVal = limitMinute ? parseInt(limitMinute, 10) : undefined;
      const result = await onCreateKey(trimmed, monthVal, minuteVal);
      if (result) {
        setKeyValue(result);
        setPhase("done");
      } else {
        setPhase("form");
        setNameError("Failed to create key. Please try again.");
      }
    } catch (err) {
      setPhase("form");
      setNameError(
        err instanceof Error
          ? err.message
          : "Failed to create key. Please try again."
      );
    }
  };

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDismiss = () => {
    setCopied(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={phase !== "loading"}
        className="p-0 gap-0 overflow-hidden max-w-[624px] sm:max-w-[624px] max-h-[calc(100vh-4rem)] overflow-y-auto"
      >
        {/* Header */}
        <div style={{ padding: "30px 30px 24px 30px" }}>
          <p className="eyebrow-sm text-ink-muted mb-4">API KEYS</p>
          <DialogTitle asChild>
            <h2 className="font-dot-gothic leading-none mb-3" style={{ fontSize: "28px" }}>
              {phase === "done" ? "Your New API Key" : "Create Key"}
            </h2>
          </DialogTitle>
          <DialogDescription className="text-sm text-ink-muted">
            {phase === "done"
              ? "Please copy the code below and keep it in a safe place. You won't be able to see it again."
              : "Set a name and optional rate limits for your new API key."}
          </DialogDescription>
        </div>

        {/* Banner with padding */}
        <div style={{ padding: "0 30px" }}>
          <div
            className="w-full flex items-center justify-center"
            style={{
              height: "159px",
              backgroundImage: "url(/img/backgrounds/bg-carousel-1.webp)",
              backgroundSize: "100% 100%",
            }}
          >
            <div className="border border-white/20 bg-white/10 p-4 backdrop-blur-sm">
              <Key className="size-8 text-white/60" />
            </div>
          </div>
        </div>

        {/* Content */}
        <div style={{ padding: "24px 30px 30px 30px" }}>
          {phase === "loading" && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-6 animate-spin text-ink-muted" />
            </div>
          )}

          {phase === "form" && (
            <div className="space-y-5 animate-in fade-in slide-in-from-bottom-2 duration-200">
              {/* Key name */}
              <div className="space-y-1.5">
                <label className="text-sm font-medium block">
                  Give your key a memorable name
                </label>
                <div className="relative">
                  <Input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameError) setNameError(null);
                    }}
                    placeholder="e.g. Production, Development, Testing ..."
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreate();
                    }}
                    className="pr-10"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => name && handleCopy(name)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors disabled:opacity-30"
                    disabled={!name}
                    aria-label="Copy key name"
                  >
                    {copied ? (
                      <Check className="size-4 text-success" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                  </button>
                </div>
                {nameError && (
                  <p className="text-xs text-error">{nameError}</p>
                )}
              </div>

              {/* Monthly limit */}
              <div className="space-y-1.5">
                <label htmlFor="create-key-limit-month" className="text-sm font-medium block">
                  Monthly request limit
                </label>
                <p className="text-xs text-ink-muted">
                  Max {teamLimitMonth != null ? teamLimitMonth.toLocaleString() : "10,000"}
                </p>
                <Input
                  id="create-key-limit-month"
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
                />
              </div>

              {/* Per-minute limit */}
              <div className="space-y-1.5">
                <label htmlFor="create-key-limit-minute" className="text-sm font-medium block">
                  Requests per minute
                </label>
                <p className="text-xs text-ink-muted">
                  Max {teamLimitMinute != null ? teamLimitMinute.toLocaleString() : "200"}
                </p>
                <Input
                  id="create-key-limit-minute"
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
                />
              </div>

              {validationError && (
                <p className="text-xs text-error">{validationError}</p>
              )}

              <Button
                onClick={handleCreate}
                disabled={!!validationError}
                className="w-full"
                data-track-event="key_created"
                data-track-section="create-key-dialog"
              >
                CREATE KEY
              </Button>
            </div>
          )}

          {phase === "done" && keyValue && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="space-y-2">
                <label className="eyebrow-sm text-ink-muted block">Your Key</label>
                <div className="relative">
                  <Input
                    readOnly
                    value={keyValue}
                    className="pr-10 font-dot-gothic font-normal bg-background text-ink-muted" style={{ fontSize: "14px" }}
                  />
                  <button
                    type="button"
                    onClick={() => handleCopy(keyValue)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink transition-colors"
                    aria-label="Copy API key"
                  >
                    {copied ? (
                      <Check className="size-4 text-success" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                  </button>
                </div>
              </div>

              <p className="eyebrow-sm leading-relaxed" style={{ color: "#6b7fa3" }}>
                Make sure to save this key somewhere safe. You will not be able
                to view it again after closing this screen.
              </p>

              <Button
                onClick={handleDismiss}
                className="w-full"
                data-track-event="key_saved"
                data-track-section="create-key-dialog"
              >
                I SAVED MY KEY
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
