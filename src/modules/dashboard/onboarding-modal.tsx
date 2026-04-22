"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";

interface OnboardingModalProps {
  open: boolean;
  onComplete: (data: {
    name: string;
    company: string;
    job_position: string;
    intended_use: string;
  }) => Promise<void>;
}

export function OnboardingModal({ open, onComplete }: OnboardingModalProps) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [jobPosition, setJobPosition] = useState("");
  const [intendedUse, setIntendedUse] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = name.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    setSaving(true);
    setError(null);

    try {
      await onComplete({
        name: name.trim(),
        company: company.trim(),
        job_position: jobPosition.trim(),
        intended_use: intendedUse.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={() => {
        /* non-dismissable */
      }}
    >
      <DialogContent
        className="sm:max-w-md [&>:is([data-radix-dialog-content])]:outline-none"
        showCloseButton={false}
      >
        <DialogHeader>
          <DialogTitle>Welcome to Nixtla</DialogTitle>
          <DialogDescription>
            Tell us a bit about yourself to get started.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="onboard-name">
              Full Name <span className="text-destructive">*</span>
            </Label>
            <Input
              id="onboard-name"
              value={name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setName(e.target.value)
              }
              placeholder="Your name"
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="onboard-company">Company</Label>
            <Input
              id="onboard-company"
              value={company}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setCompany(e.target.value)
              }
              placeholder="Your company"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="onboard-job">Job Position</Label>
            <Input
              id="onboard-job"
              value={jobPosition}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setJobPosition(e.target.value)
              }
              placeholder="Your role"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="onboard-use">How do you plan to use Nixtla?</Label>
            <Input
              id="onboard-use"
              value={intendedUse}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setIntendedUse(e.target.value)
              }
              placeholder="e.g. demand forecasting, energy, research..."
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button
            type="submit"
            className="w-full"
            disabled={!isValid || saving}
          >
            {saving ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Saving...
              </>
            ) : (
              "Get Started"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
