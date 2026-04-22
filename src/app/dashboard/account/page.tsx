"use client";

import { useState } from "react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Button } from "@/shared/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/shared/components/ui/alert-dialog";
import { useUserProfile } from "@/shared/hooks/use-dashboard-data";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import { supabase } from "@/shared/lib/supabase/client";
import { track } from "@/shared/lib/analytics";

function getInitials(name: string | null | undefined, email: string): string {
  if (name) {
    const parts = name.trim().split(" ");
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0][0].toUpperCase();
  }
  return email[0]?.toUpperCase() ?? "U";
}

const FIELD_STYLE: React.CSSProperties = {
  width: "100%",
  border: "none",
  outline: "none",
  background: "transparent",
  fontSize: "13px",
  fontFamily: "NeueMontreal",
  color: "var(--foreground)",
  padding: 0,
};

export default function AccountPage() {
  const { profile, loading, updateProfile } = useUserProfile();
  const { user, signOut } = useAuth();

  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [jobPosition, setJobPosition] = useState("");
  const [intendedUse, setIntendedUse] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [initialized, setInitialized] = useState(false);

  if (profile && !initialized) {
    setName(profile.name ?? "");
    setCompany(profile.details?.company ?? "");
    setJobPosition(profile.details?.job_position ?? "");
    setIntendedUse(profile.details?.intended_use ?? "");
    setInitialized(true);
  }

  const userEmail = profile?.email ?? user?.email ?? "";
  const displayName = profile?.name || user?.user_metadata?.full_name || user?.user_metadata?.name || null;
  const avatarUrl = user?.user_metadata?.avatar_url ?? user?.user_metadata?.picture ?? null;

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);
    try {
      await updateProfile({
        name,
        details: { company, job_position: jobPosition, intended_use: intendedUse },
      });
      track({ event: "account_updated" });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // Error handling could be expanded
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    track({ event: "account_deletion_initiated" });
    try {
      if (profile?.id) {
        await supabase.from("users").update({ status: "deleted" }).eq("id", profile.id);
      }
      await signOut();
    } catch {
      // Error handling could be expanded
    }
  };

  if (loading) {
    return (
      <div style={{ padding: "20px 30px 20px 30px" }}>
        <Skeleton className="h-3 w-28 mb-2" />
        <Skeleton className="h-10 w-72 mb-2" />
        <Skeleton className="h-4 w-96 mb-6" />
        <div className="flex gap-5 mb-5">
          <Skeleton style={{ width: 120, height: 120, flexShrink: 0 }} />
          <div className="space-y-2 pt-1">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-5 w-12" />
          </div>
        </div>
        <Skeleton className="h-56 w-full max-w-[560px]" />
      </div>
    );
  }

  return (
    <div style={{ padding: "15px 30px 30px 30px" }}>
      {/* Eyebrow */}
      <p className="eyebrow-sm text-ink-muted mb-[30px]">ACCOUNT SETTINGS</p>

      {/* Heading */}
      <h1
        className="font-dot-gothic leading-none"
        style={{ fontSize: "38px", marginBottom: "16px" }}
      >
        Account Settings
      </h1>

      {/* Description */}
      <p className="text-sm text-ink-muted" style={{ marginBottom: "20px" }}>
        Manage your Nixtla account settings. Update your preferences, security, and profile
        details in one place.
      </p>

      {/* My Account section header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "8px",
        }}
      >
        <span className="eyebrow-sm">My Account</span>

        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              className="h-auto"
              style={{ padding: "10.5px 8px", backgroundColor: "#dc2626" }}
              data-track-event="cta_click"
              data-track-label="delete_account"
              data-track-section="account_settings"
            >
              DELETE ACCOUNT
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete your account and
                remove your data from our servers.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={handleDeleteAccount}>
                Delete Account
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Black divider */}
      <div style={{ height: "1px", backgroundColor: "#222121", marginBottom: "16px" }} />

      {/* Profile row: photo + user info */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "20px",
          marginBottom: "20px",
        }}
      >
        {/* Avatar with change photo overlay */}
        <div
          style={{
            position: "relative",
            width: 160,
            height: 160,
            flexShrink: 0,
            cursor: "pointer",
            overflow: "hidden",
          }}
        >
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName ?? "Avatar"}
              style={{ width: 160, height: 160, objectFit: "cover" }}
            />
          ) : (
            <div
              style={{
                width: 160,
                height: 160,
                backgroundImage: "url('/img/backgrounds/bg-carousel-1.webp')",
                backgroundSize: "cover",
                backgroundPosition: "center",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: 46,
                  height: 46,
                  border: "2px solid white",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.5">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
            </div>
          )}
          {/* Change photo button — small, bottom-right corner */}
          <div
            style={{
              position: "absolute",
              bottom: 6,
              right: 6,
              backgroundColor: "#f6f4f0",
              color: "#222121",
              fontSize: "8px",
              fontFamily: "Supply",
              fontWeight: 500,
              letterSpacing: "0.06em",
              padding: "3px 6px",
              whiteSpace: "nowrap",
              cursor: "pointer",
            }}
          >
            CHANGE PHOTO
          </div>
        </div>

        {/* User info */}
        <div>
          <p
            style={{
              fontSize: "32px",
              fontWeight: 400,
              fontFamily: "NeueMontreal",
              marginBottom: "4px",
              lineHeight: 1.1,
            }}
          >
            {displayName || "Your Name"}{" "}
            <span className="text-ink-muted" style={{ fontSize: "22px", fontWeight: 400 }}>
              (You)
            </span>
          </p>
          <p
            className="font-dot-gothic"
            style={{ fontSize: "16px", marginBottom: "10px", fontWeight: 400 }}
          >
            {userEmail || "youremail@email.com"}
          </p>
          <span
            style={{
              display: "inline-block",
              backgroundColor: "#5b6fc4",
              color: "white",
              fontSize: "9px",
              fontFamily: "Supply",
              fontWeight: 500,
              letterSpacing: "0.08em",
              padding: "3px 8px",
            }}
          >
            USER
          </span>
        </div>
      </div>

      {/* Form fields — label above each bordered input */}
      <div style={{ maxWidth: "560px", display: "flex", flexDirection: "column", gap: "10px" }}>
        {/* NAME */}
        <div>
          <p className="eyebrow-sm" style={{ marginBottom: "4px" }}>NAME</p>
          <div style={{ border: "1px solid #e2dfd9", padding: "7px 14px" }}>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              style={FIELD_STYLE}
            />
          </div>
        </div>

        {/* EMAIL */}
        <div>
          <p className="eyebrow-sm" style={{ marginBottom: "4px" }}>EMAIL</p>
          <div style={{ border: "1px solid #e2dfd9", padding: "7px 14px", opacity: 0.6 }}>
            <input
              value={userEmail}
              disabled
              style={{ ...FIELD_STYLE, cursor: "not-allowed" }}
            />
          </div>
        </div>

        {/* COMPANY */}
        <div>
          <p className="eyebrow-sm" style={{ marginBottom: "4px" }}>COMPANY</p>
          <div style={{ border: "1px solid #e2dfd9", padding: "7px 14px" }}>
            <input
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              placeholder="Your company"
              style={FIELD_STYLE}
            />
          </div>
        </div>

        {/* JOB TITLE */}
        <div>
          <p className="eyebrow-sm" style={{ marginBottom: "4px" }}>JOB TITLE</p>
          <div style={{ border: "1px solid #e2dfd9", padding: "7px 14px" }}>
            <input
              value={jobPosition}
              onChange={(e) => setJobPosition(e.target.value)}
              placeholder="Your role"
              style={FIELD_STYLE}
            />
          </div>
        </div>

        {/* INTENDED USE */}
        <div>
          <p className="eyebrow-sm" style={{ marginBottom: "4px" }}>INTENDED USE</p>
          <div style={{ border: "1px solid #e2dfd9", padding: "7px 14px" }}>
            <input
              value={intendedUse}
              onChange={(e) => setIntendedUse(e.target.value)}
              placeholder="e.g. demand forecasting, energy, research..."
              style={FIELD_STYLE}
            />
          </div>
        </div>
      </div>

      {/* SAVE CHANGES — outside the form, right-aligned */}
      <div style={{ maxWidth: "560px", display: "flex", justifyContent: "flex-end", marginTop: "12px" }}>
        <Button
          variant="ghost"
          onClick={handleSave}
          disabled={saving}
          className="h-auto p-0 hover:bg-transparent"
          style={{ color: saved ? "var(--muted-foreground)" : "var(--foreground)", opacity: saving ? 0.6 : 1 }}
          data-track-event="account_updated"
          data-track-label="save_changes"
          data-track-section="account_settings"
        >
          {saving ? "SAVING..." : saved ? "SAVED!" : "SAVE CHANGES"}
        </Button>
      </div>
    </div>
  );
}
