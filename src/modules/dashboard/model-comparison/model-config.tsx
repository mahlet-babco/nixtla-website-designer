"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Checkbox } from "@/shared/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Eye, EyeOff, Play, Plus, X } from "lucide-react";
import type { ComparisonConfig } from "@/shared/types/model-comparison";

interface ModelConfigProps {
  hasData: boolean;
  detectedFreq?: string;
  onRun: (config: ComparisonConfig) => void;
  loading: boolean;
}

const MODEL_GROUPS = [
  {
    label: "TimeGPT-1",
    models: [
      {
        id: "timegpt-1",
        label: "TimeGPT-1",
        description: "Fast and accurate for most use cases",
      },
      {
        id: "timegpt-1-long-horizon",
        label: "TimeGPT-1 Long Horizon",
        description: "Better for horizons beyond one seasonal cycle",
      },
    ],
  },
  {
    label: "TimeGPT-2 (preview access required)",
    models: [
      {
        id: "timegpt-2.1",
        label: "TimeGPT-2.1",
        description: "Next-gen foundation model, highest accuracy",
      },
      {
        id: "timegpt-2-mini",
        label: "TimeGPT-2 Mini",
        description: "Smaller, faster TimeGPT-2 variant",
      },
      {
        id: "timegpt-2-pro",
        label: "TimeGPT-2 Pro",
        description: "Production-grade TimeGPT-2",
      },
      {
        id: "timegpt-2-lab",
        label: "TimeGPT-2 Lab",
        description: "Experimental TimeGPT-2 features",
      },
    ],
  },
];

const FREQUENCIES = [
  { value: "H", label: "Hourly" },
  { value: "D", label: "Daily" },
  { value: "W", label: "Weekly" },
  { value: "M", label: "Monthly" },
  { value: "Y", label: "Yearly" },
];

const CONFIDENCE_OPTIONS = [
  { value: "none", label: "None" },
  { value: "80", label: "80%" },
  { value: "90", label: "90%" },
  { value: "95", label: "95%" },
  { value: "99", label: "99%" },
];

export function ModelConfig({
  hasData,
  detectedFreq,
  onRun,
  loading,
}: ModelConfigProps) {
  const [selectedModels, setSelectedModels] = useState<string[]>(["timegpt-1"]);
  const [horizon, setHorizon] = useState(12);
  const [freq, setFreq] = useState(detectedFreq ?? "M");
  const [nWindows, setNWindows] = useState(3);
  const [confidence, setConfidence] = useState("none");
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [customModelInput, setCustomModelInput] = useState("");
  const [customModelIds, setCustomModelIds] = useState<string[]>([]);

  // Sync freq when detectedFreq changes from parent
  const effectiveFreq = detectedFreq && !freq ? detectedFreq : freq;

  const toggleModel = (modelId: string, checked: boolean) => {
    if (checked) {
      setSelectedModels((prev) => [...prev, modelId]);
    } else {
      setSelectedModels((prev) => prev.filter((m) => m !== modelId));
    }
  };

  const addCustomModel = () => {
    const trimmed = customModelInput.trim();
    if (
      !trimmed ||
      customModelIds.includes(trimmed) ||
      selectedModels.includes(trimmed)
    )
      return;
    setCustomModelIds((prev) => [...prev, trimmed]);
    setSelectedModels((prev) => [...prev, trimmed]);
    setCustomModelInput("");
  };

  const removeCustomModel = (modelId: string) => {
    setCustomModelIds((prev) => prev.filter((m) => m !== modelId));
    setSelectedModels((prev) => prev.filter((m) => m !== modelId));
  };

  const handleRun = () => {
    const level =
      confidence !== "none" ? [parseInt(confidence, 10)] : undefined;

    onRun({
      models: selectedModels,
      h: horizon,
      freq: effectiveFreq,
      n_windows: nWindows,
      level,
      apiKey,
    });
  };

  const canRun =
    hasData &&
    selectedModels.length > 0 &&
    apiKey.trim().length > 0 &&
    !loading;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Configuration</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5 flex-1 overflow-y-auto">
        {/* API Key */}
        <div className="space-y-1.5">
          <Label className="text-sm">Nixtla API Key</Label>
          <div className="relative">
            <Input
              type={showKey ? "text" : "password"}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="nxla_…"
              className="pr-9 font-mono text-xs"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink hover:text-ink-muted"
              aria-label={showKey ? "Hide API key" : "Show API key"}
            >
              {showKey ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Model Selection */}
        <div className="space-y-3">
          <Label className="text-sm">Models</Label>
          {MODEL_GROUPS.map((group) => (
            <div key={group.label} className="space-y-1.5">
              <p className="text-xs text-ink-muted font-medium">
                {group.label}
              </p>
              {group.models.map((model) => (
                <div
                  key={model.id}
                  className="flex items-start gap-2.5 p-2.5 rounded-none border border-border bg-surface"
                >
                  <Checkbox
                    id={model.id}
                    checked={selectedModels.includes(model.id)}
                    onCheckedChange={(checked: boolean | "indeterminate") =>
                      toggleModel(model.id, checked === true)
                    }
                    className="mt-0.5"
                  />
                  <div>
                    <label
                      htmlFor={model.id}
                      className="text-sm font-medium cursor-pointer leading-none"
                    >
                      {model.label}
                    </label>
                    <p className="text-xs text-ink-muted mt-0.5">
                      {model.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ))}

          {/* Custom model IDs (e.g. Chronos, Lag-Llama, fine-tuned models) */}
          <div className="space-y-1.5">
            <p className="text-xs text-ink-muted font-medium">
              Custom / Other providers
            </p>
            {customModelIds.map((id) => (
              <div
                key={id}
                className="flex items-center gap-2 p-2.5 rounded-md border border-border bg-surface"
              >
                <Checkbox checked disabled className="mt-0" />
                <span className="flex-1 text-sm font-mono truncate">{id}</span>
                <button
                  type="button"
                  onClick={() => removeCustomModel(id)}
                  className="text-ink-muted hover:text-destructive transition-colors"
                  title="Remove"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-2">
              <Input
                value={customModelInput}
                onChange={(e) => setCustomModelInput(e.target.value)}
                placeholder="e.g. chronos-t5-large, amazon/chronos…"
                className="flex-1 h-8 text-xs font-mono"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomModel();
                  }
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-8 px-2 shrink-0"
                onClick={addCustomModel}
                disabled={!customModelInput.trim()}
                title="Add custom model"
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="text-ink-muted">
              Availability depends on your Nixtla API access level.
            </p>
          </div>
        </div>

        {/* Horizon & Frequency */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-sm">Horizon (h)</Label>
            <Input
              type="number"
              min={1}
              max={200}
              value={horizon}
              onChange={(e) =>
                setHorizon(
                  Math.max(1, Math.min(200, parseInt(e.target.value, 10) || 1))
                )
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm">Frequency</Label>
            <Select value={effectiveFreq} onValueChange={setFreq}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FREQUENCIES.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* CV Windows & Confidence */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-sm">CV Windows</Label>
            <Input
              type="number"
              min={2}
              max={10}
              value={nWindows}
              onChange={(e) =>
                setNWindows(
                  Math.max(2, Math.min(10, parseInt(e.target.value, 10) || 2))
                )
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-sm">Confidence Level</Label>
            <Select value={confidence} onValueChange={setConfidence}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CONFIDENCE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Run Button */}
        <Button
          onClick={handleRun}
          disabled={!canRun}
          className="w-full"
          size="sm"
        >
          {loading ? (
            <>
              <span className="animate-spin mr-2">⟳</span>
              Running…
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 mr-1.5" />
              Run Comparison
            </>
          )}
        </Button>

        {!hasData && (
          <p className="text-xs text-ink-muted text-center">
            Load data first to enable comparison
          </p>
        )}
        {hasData && selectedModels.length === 0 && (
          <p className="text-xs text-ink-muted text-center">
            Select at least one model
          </p>
        )}
        {hasData && selectedModels.length > 0 && !apiKey.trim() && (
          <p className="text-xs text-ink-muted text-center">
            Enter your Nixtla API key to run
          </p>
        )}
      </CardContent>
    </Card>
  );
}
