"use client";

import { Badge } from "@/shared/components/ui/badge";
import type { UserRow } from "./users-table";

interface GeneralInfoTabProps {
  user: UserRow;
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3 border-b last:border-b-0">
      <dt className="text-xs font-medium text-ink-muted uppercase tracking-wide">
        {label}
      </dt>
      <dd className="text-sm">
        {value || <span className="text-ink-muted">-</span>}
      </dd>
    </div>
  );
}

function StatusBadge({ status }: { status: string | null }) {
  if (!status) return <span className="text-ink-muted">-</span>;

  const variant = status === "active" ? "default" : "secondary";
  return (
    <Badge variant={variant} className="text-xs">
      {status}
    </Badge>
  );
}

export function GeneralInfoTab({ user }: GeneralInfoTabProps) {
  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">General Info</h3>

      <div className="grid gap-x-8 sm:grid-cols-2">
        {/* Left column: identity */}
        <dl>
          <InfoRow
            label="Status"
            value={<StatusBadge status={user.status} />}
          />
          <InfoRow label="Email" value={user.email} />
          <InfoRow label="Name" value={user.name} />
          <InfoRow label="Company" value={user.company} />
          <InfoRow label="Job Position" value={user.job_position} />
          <InfoRow label="Intended Use" value={user.intended_use} />
        </dl>

        {/* Right column: system */}
        <dl>
          <InfoRow label="HubSpot ID" value={user.hubspot_id} />
          <InfoRow label="Team" value={user.team?.teamName} />
          <InfoRow label="Permissions" value={user.team?.permissions} />
          <InfoRow
            label="Created"
            value={new Date(user.created_at).toLocaleString()}
          />
          <InfoRow
            label="Updated"
            value={
              user.updated_at
                ? new Date(user.updated_at).toLocaleString()
                : null
            }
          />
        </dl>
      </div>
    </div>
  );
}
