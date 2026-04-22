"use client";

import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/shared/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/shared/components/ui/avatar";
import { RateLimitForm } from "./rate-limit-form";
import { AdminUsageTab } from "./admin-usage-tab";
import { GeneralInfoTab } from "./general-info-tab";
import { AdminApiKeysTab } from "./admin-api-keys-tab";
import { AdminStripeTab } from "./admin-stripe-tab";
import { AdminLogsTab } from "./admin-logs-tab";
import type { UserRow } from "./users-table";

interface UserDetailModalProps {
  user: UserRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
}

function getInitials(name: string | null, email: string): string {
  if (name) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2)
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return parts[0].slice(0, 2).toUpperCase();
  }
  return email.split("@")[0].slice(0, 2).toUpperCase();
}

const tabTriggerClass =
  "rounded-none border-none px-3 py-2.5 text-xs sm:text-sm sm:px-6 data-[state=active]:bg-ink data-[state=active]:text-canvas data-[state=active]:shadow-none data-[state=inactive]:bg-transparent";

export function UserDetailModal({
  user,
  open,
  onOpenChange,
  onSaved,
}: UserDetailModalProps) {
  if (!user) return null;

  const initials = getInitials(user.name, user.email);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl sm:max-w-5xl h-[80vh] max-h-[80vh] overflow-hidden p-0 gap-0 flex flex-col">
        <DialogTitle className="sr-only">
          User Details: {user.email}
        </DialogTitle>
        <div className="flex flex-col flex-1 min-h-0">
          {/* Top header: user info — white background */}
          <div className="border-b bg-surface px-6 py-5 shrink-0">
            <div className="flex items-center gap-4">
              <Avatar className="h-12 w-12 shrink-0">
                <AvatarFallback className="bg-ink-muted/20 text-ink text-sm font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 space-y-1">
                {user.name && (
                  <p className="font-medium text-sm">{user.name}</p>
                )}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                  <span>
                    <span className="font-medium text-ink/70">email:</span>{" "}
                    <span className="break-all">{user.email}</span>
                  </span>
                  {user.company && (
                    <span>
                      <span className="font-medium text-ink/70">company:</span>{" "}
                      {user.company}
                    </span>
                  )}
                  {user.team && (
                    <>
                      <span>
                        <span className="font-medium text-ink/70">team:</span>{" "}
                        {user.team.teamName}
                      </span>
                      <span>
                        <span className="font-medium text-ink/70">
                          team id:
                        </span>{" "}
                        <span className="font-mono text-[11px]">
                          {user.team.teamId}
                        </span>
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Tabbed content */}
          <Tabs
            defaultValue="limits"
            className="flex-1 flex flex-col min-h-0 gap-0"
          >
            {/* Tab bar — white background */}
            <div className="border-b bg-surface shrink-0 overflow-x-auto">
              <TabsList className="bg-transparent h-auto p-0 gap-0 w-full justify-start">
                <TabsTrigger value="general" className={tabTriggerClass}>
                  General Info
                </TabsTrigger>
                <TabsTrigger value="usage" className={tabTriggerClass}>
                  Usage
                </TabsTrigger>
                <TabsTrigger value="limits" className={tabTriggerClass}>
                  Limits
                </TabsTrigger>
                <TabsTrigger value="api-keys" className={tabTriggerClass}>
                  API Keys
                </TabsTrigger>
                <TabsTrigger value="stripe" className={tabTriggerClass}>
                  Stripe
                </TabsTrigger>
                <TabsTrigger value="logs" className={tabTriggerClass}>
                  Logs
                </TabsTrigger>
              </TabsList>
            </div>

            {/* Scrollable content area — fixed height fills remaining space */}
            <div className="flex-1 min-h-0 overflow-y-auto p-6 pb-8">
              <TabsContent value="general" className="mt-0">
                <GeneralInfoTab user={user} />
              </TabsContent>
              <TabsContent value="usage" className="mt-0">
                <AdminUsageTab user={user} />
              </TabsContent>
              <TabsContent value="limits" className="mt-0">
                <RateLimitForm user={user} onSaved={onSaved} />
              </TabsContent>
              <TabsContent value="api-keys" className="mt-0">
                <AdminApiKeysTab user={user} />
              </TabsContent>
              <TabsContent value="stripe" className="mt-0">
                <AdminStripeTab user={user} />
              </TabsContent>
              <TabsContent value="logs" className="mt-0">
                <AdminLogsTab user={user} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
