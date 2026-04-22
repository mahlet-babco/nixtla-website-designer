"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Key,
  Pencil,
  Power,
  PowerOff,
  Loader2,
  Check,
  X,
  Play,
  Plus,
  Copy,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Skeleton } from "@/shared/components/ui/skeleton";
import type { UserRow } from "./users-table";
import { getAccessToken } from "@/shared/lib/admin-utils";
import { formatLimit } from "@/shared/lib/format";

interface ApiKey {
  id: string;
  name: string | null;
  value: string;
  status: string;
  rate_limit_month: number;
  rate_limit_minute: number;
  created_at: string;
}

interface TestResult {
  status: number;
  statusText: string;
  body: unknown;
  elapsed: number;
}

interface AdminApiKeysTabProps {
  user: UserRow;
}

export function AdminApiKeysTab({ user }: AdminApiKeysTabProps) {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingKeyId, setEditingKeyId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [testingKeyId, setTestingKeyId] = useState<string | null>(null);
  const [testingMode, setTestingMode] = useState<
    "validate" | "forecast" | null
  >(null);
  const [testResult, setTestResult] = useState<{
    keyId: string;
    mode: "validate" | "forecast";
    result: TestResult;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Create key state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [creating, setCreating] = useState(false);
  // Security note: full key is held in state briefly so it can be shown once
  // after creation. It's visible in React DevTools — accepted trade-off for the
  // "show once, then discard" UX. State is cleared when the form is dismissed.
  const [createdKeyValue, setCreatedKeyValue] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchKeys = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`/api/admin/users/${user.id}/keys`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Failed to fetch keys");
      const json = await res.json();
      setKeys(json.keys ?? []);
    } catch (err) {
      console.error("Failed to fetch keys:", err);
      setError("Failed to load API keys.");
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => {
    fetchKeys();
  }, [fetchKeys]);

  const updateKey = async (
    keyId: string,
    updates: { name?: string; status?: string }
  ) => {
    setSaving(keyId);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`/api/admin/users/${user.id}/keys`, {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ keyId, ...updates }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to update key");
      }
      const updated = await res.json();
      // Optimistically update the local state with the returned values
      setKeys((prev) =>
        prev.map((k) => (k.id === keyId ? { ...k, ...updated } : k))
      );
      setEditingKeyId(null);
    } catch (err) {
      console.error("Failed to update key:", err);
      setError(err instanceof Error ? err.message : "Failed to update key");
    } finally {
      setSaving(null);
    }
  };

  const createKey = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      const res = await fetch(`/api/admin/users/${user.id}/keys`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: newKeyName.trim() }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to create key");
      }
      const json = await res.json();
      setCreatedKeyValue(json.fullValue);
      await fetchKeys();
    } catch (err) {
      console.error("Failed to create key:", err);
      setError(err instanceof Error ? err.message : "Failed to create key");
    } finally {
      setCreating(false);
    }
  };

  const dismissCreateForm = () => {
    setShowCreateForm(false);
    setNewKeyName("");
    setCreatedKeyValue(null);
    setCopied(false);
  };

  const copyKey = async () => {
    if (!createdKeyValue) return;
    await navigator.clipboard.writeText(createdKeyValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const testKey = async (key: ApiKey, mode: "validate" | "forecast") => {
    setTestingKeyId(key.id);
    setTestingMode(mode);
    setTestResult(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("Not authenticated");

      // Send only the key ID — backend fetches full key from DB and tests it
      const res = await fetch("/api/admin/test-key", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ keyId: key.id, mode }),
      });
      if (!res.ok) throw new Error("Failed to test key");
      const result: TestResult = await res.json();
      setTestResult({ keyId: key.id, mode, result });
    } catch (err) {
      console.error("Failed to test key:", err);
      setTestResult({
        keyId: key.id,
        mode,
        result: {
          status: 0,
          statusText: "Request failed",
          body: String(err),
          elapsed: 0,
        },
      });
    } finally {
      setTestingKeyId(null);
      setTestingMode(null);
    }
  };

  const startEdit = (key: ApiKey) => {
    setEditingKeyId(key.id);
    setEditName(key.name ?? "");
  };

  const cancelEdit = () => {
    setEditingKeyId(null);
    setEditName("");
  };

  const saveEdit = () => {
    if (!editingKeyId || !editName.trim()) return;
    updateKey(editingKeyId, { name: editName.trim() });
  };

  const toggleKeyStatus = (key: ApiKey) => {
    const newStatus = key.status === "active" ? "inactive" : "active";
    updateKey(key.id, { status: newStatus });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">API Keys</h3>
        <div className="flex items-center gap-3">
          <span>
            {keys.filter((k) => k.status === "active").length} active /{" "}
            {keys.length} total
          </span>
          {!showCreateForm && (
            <Button
              size="sm"
              onClick={() => setShowCreateForm(true)}
              disabled={loading}
              data-track-event="admin_action"
              data-track-label="create_key_open"
              data-track-section="admin_api_keys"
            >
              <Plus className="size-3.5" />
              Create Key
            </Button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-4 py-3">
          <AlertTriangle className="error-icon" />
          <p className="text-sm text-destructive">{error}</p>
          <Button
            variant="ghost"
            size="icon"
            className="h-5 w-5 ml-auto shrink-0"
            onClick={() => setError(null)}
          >
            <X className="size-3" />
          </Button>
        </div>
      )}

      {/* Create key form */}
      {showCreateForm && (
        <div className="border p-4 space-y-3">
          {createdKeyValue ? (
            <>
              <p className="text-sm font-medium text-success">
                Key created successfully
              </p>
              <p>Copy this key now — you won&apos;t be able to see it again.</p>
              <div className="flex items-center gap-2">
                <code className="text-xs font-mono bg-surface px-2 py-1.5 flex-1 break-all select-all">
                  {createdKeyValue}
                </code>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={copyKey}
                  className="shrink-0"
                  data-track-event="admin_action"
                  data-track-label="copy_created_key"
                  data-track-section="admin_api_keys"
                >
                  {copied ? (
                    <Check className="size-3.5" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                  {copied ? "Copied" : "Copy"}
                </Button>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={dismissCreateForm}
                data-track-event="admin_action"
                data-track-label="dismiss_create_form"
                data-track-section="admin_api_keys"
              >
                Done
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm font-medium">Create a new API key</p>
              <div className="flex items-center gap-2">
                <Input
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Key name (e.g. Production, Testing…)"
                  className="text-sm"
                  autoFocus
                  disabled={creating}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") createKey();
                    if (e.key === "Escape") dismissCreateForm();
                  }}
                />
                <Button
                  size="sm"
                  onClick={createKey}
                  disabled={!newKeyName.trim() || creating}
                  className="shrink-0"
                  data-track-event="admin_action"
                  data-track-label="create_key_submit"
                  data-track-section="admin_api_keys"
                >
                  {creating ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Plus className="size-3.5" />
                  )}
                  {creating ? "Creating..." : "Create"}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={dismissCreateForm}
                  disabled={creating}
                  data-track-event="admin_action"
                  data-track-label="create_key_cancel"
                  data-track-section="admin_api_keys"
                >
                  Cancel
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Keys list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between border p-4"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-5 w-14" />
              </div>
              <Skeleton className="h-8 w-8" />
            </div>
          ))}
        </div>
      ) : keys.length === 0 ? (
        <div className="empty-state-box">
          <Key className="size-10 text-ink-muted mb-4" />
          <h4 className="text-lg font-medium">No API keys</h4>
          <p className="field-hint mb-4">This user has no API keys yet.</p>
          {!showCreateForm && (
            <Button
              size="sm"
              onClick={() => setShowCreateForm(true)}
              data-track-event="admin_action"
              data-track-label="create_first_key"
              data-track-section="admin_api_keys"
            >
              <Plus className="size-3.5" />
              Create first key
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {keys.map((key) => (
            <div key={key.id} className="border">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between p-3 sm:p-4 gap-2 sm:gap-4">
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  {editingKeyId === key.id ? (
                    <div className="flex items-center gap-2">
                      <Input
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="h-7 text-sm"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") saveEdit();
                          if (e.key === "Escape") cancelEdit();
                        }}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        onClick={saveEdit}
                        disabled={!editName.trim() || saving === key.id}
                        data-track-event="admin_action"
                        data-track-label="save_key_name"
                        data-track-section="admin_api_keys"
                      >
                        {saving === key.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Check className="size-3.5 text-success" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        onClick={cancelEdit}
                        data-track-event="admin_action"
                        data-track-label="cancel_edit_key"
                        data-track-section="admin_api_keys"
                      >
                        <X className="size-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      {key.name && (
                        <span className="text-sm font-medium truncate max-w-[200px]">
                          {key.name}
                        </span>
                      )}
                      <Badge
                        variant={
                          key.status === "active" ? "secondary" : "outline"
                        }
                        className="text-xs shrink-0"
                      >
                        {key.status}
                      </Badge>
                    </div>
                  )}
                  <code className="text-xs font-mono text-ink-muted truncate">
                    {key.value}
                  </code>
                  <span>
                    {formatLimit(key.rate_limit_month)}/mo &middot;{" "}
                    {formatLimit(key.rate_limit_minute)}/min &middot; Created{" "}
                    {new Date(key.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                  {editingKeyId !== key.id && (
                    <>
                      {key.status === "active" && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="group h-8 w-8"
                            onClick={() => testKey(key, "validate")}
                            disabled={testingKeyId === key.id}
                            aria-label={`Validate key ${key.name ?? key.value}`}
                            title="Validate key"
                            data-track-event="admin_action"
                            data-track-label="validate_key"
                            data-track-section="admin_api_keys"
                          >
                            {testingKeyId === key.id &&
                            testingMode === "validate" ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <Play className="size-3.5 text-ink-muted transition-colors" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="group h-8 w-8"
                            onClick={() => testKey(key, "forecast")}
                            disabled={testingKeyId === key.id}
                            aria-label={`Test forecast with key ${key.name ?? key.value}`}
                            title="Test forecast call"
                            data-track-event="admin_action"
                            data-track-label="test_forecast"
                            data-track-section="admin_api_keys"
                          >
                            {testingKeyId === key.id &&
                            testingMode === "forecast" ? (
                              <Loader2 className="size-3.5 animate-spin" />
                            ) : (
                              <BarChart3 className="size-3.5 text-ink-muted transition-colors" />
                            )}
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="group h-8 w-8"
                        onClick={() => startEdit(key)}
                        aria-label={`Edit key ${key.name ?? key.value}`}
                        title="Edit name"
                        data-track-event="admin_action"
                        data-track-label="edit_key_name"
                        data-track-section="admin_api_keys"
                      >
                        <Pencil className="size-3.5 text-ink-muted transition-colors" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="group h-8 w-8"
                        onClick={() => toggleKeyStatus(key)}
                        disabled={saving === key.id}
                        aria-label={
                          key.status === "active"
                            ? "Deactivate key"
                            : "Activate key"
                        }
                        title={
                          key.status === "active" ? "Deactivate" : "Activate"
                        }
                        data-track-event="admin_action"
                        data-track-label={
                          key.status === "active"
                            ? "deactivate_key"
                            : "activate_key"
                        }
                        data-track-section="admin_api_keys"
                      >
                        {saving === key.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : key.status === "active" ? (
                          <PowerOff className="size-3.5 text-ink-muted group-hover:text-destructive transition-colors" />
                        ) : (
                          <Power className="size-3.5 text-ink-muted group-hover:text-success transition-colors" />
                        )}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {/* Test result inline */}
              {testResult?.keyId === key.id && (
                <div className="border-t px-3 sm:px-4 py-3 bg-surface/30">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xs font-medium">
                      {testResult.mode === "forecast"
                        ? "Forecast Test"
                        : "Validate Key"}
                    </span>
                    <Badge
                      variant={
                        testResult.result.status >= 200 &&
                        testResult.result.status < 300
                          ? "secondary"
                          : "destructive"
                      }
                      className="text-xs"
                    >
                      {testResult.result.status} {testResult.result.statusText}
                    </Badge>
                    <span>{testResult.result.elapsed}ms</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 ml-auto"
                      onClick={() => setTestResult(null)}
                      data-track-event="admin_action"
                      data-track-label="dismiss_test_result"
                      data-track-section="admin_api_keys"
                    >
                      <X className="size-3" />
                    </Button>
                  </div>
                  <pre className="text-xs font-mono text-ink-muted bg-canvas border p-2 overflow-x-auto max-h-32 overflow-y-auto whitespace-pre-wrap break-all">
                    {typeof testResult.result.body === "string"
                      ? testResult.result.body
                      : JSON.stringify(testResult.result.body, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
