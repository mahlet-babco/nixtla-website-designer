"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Loader2, AlertTriangle } from "lucide-react";

interface DeleteKeyDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => Promise<void>;
  keyId: string;
}

export function DeleteKeyDialog({
  open,
  onOpenChange,
  onConfirm,
  keyId,
}: DeleteKeyDialogProps) {
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);

  const isConfirmed = confirmation.trim().toLowerCase() === "delete";

  // Reset state when dialog opens
  useEffect(() => {
    if (open) {
      setConfirmation("");
      setLoading(false);
    }
  }, [open]);

  const handleDelete = async () => {
    if (!isConfirmed) return;
    setLoading(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // Error handling is done by the parent
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={!loading}>
        <DialogHeader>
          <DialogTitle asChild>
            <h3 className="text-base leading-none font-semibold">
              Deactivate API Key
            </h3>
          </DialogTitle>
          <DialogDescription>
            This action cannot be undone. The key ending in &ldquo;...
            {String(keyId).slice(-6)}&rdquo; will be permanently deactivated.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-start gap-2 border border-destructive/40 bg-destructive/5 px-3 py-2.5">
            <AlertTriangle className="error-icon" />
            <p className="text-sm font-medium text-destructive">
              Any applications using this key will lose access immediately. This
              action is irreversible.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="delete-key-confirmation"
              className="text-sm font-medium mb-1"
            >
              Type{" "}
              <span className="font-supply bg-destructive text-destructive px-1.5 py-0.5 text-xs">
                delete
              </span>{" "}
              to confirm
            </label>
            <Input
              id="delete-key-confirmation"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              placeholder="delete"
              onKeyDown={(e) => {
                if (e.key === "Enter" && isConfirmed) handleDelete();
              }}
              className="sidebar-item"
              autoFocus
              disabled={loading}
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={!isConfirmed || loading}
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Deactivating...
                </>
              ) : (
                "Deactivate Key"
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
