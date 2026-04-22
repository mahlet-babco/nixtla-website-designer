"use client";

import { useState } from "react";
import { LayoutGrid, List, Search, Trash2, User } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Badge } from "@/shared/components/ui/badge";
import { useDashboardData } from "@/shared/context/dashboard-data-context";
import { useTeamMembers } from "@/shared/hooks/use-dashboard-data";

function getInitials(name: string): string {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return (name[0] ?? "?").toUpperCase();
}

function Avatar({
  name,
  avatar,
  size,
}: {
  name: string;
  avatar?: string;
  size: number;
}) {
  const [failed, setFailed] = useState(false);

  if (avatar && !failed) {
    return (
      <img
        src={avatar}
        alt={name}
        onError={() => setFailed(true)}
        style={{
          width: size,
          height: size,
          objectFit: "cover",
          flexShrink: 0,
          display: "block",
        }}
      />
    );
  }
  return (
    <div
      style={{
        width: size,
        height: size,
        background: "#5b6fc4",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        fontSize: size * 0.4,
        fontFamily: "Supply",
        color: "white",
        fontWeight: 500,
      }}
    >
      {getInitials(name)}
    </div>
  );
}

const ROLE_COLORS: Record<string, { bg: string; text: string }> = {
  owner:   { bg: "#433E6F", text: "#ffffff" },
  admin:   { bg: "#433E6F", text: "#ffffff" },
  member:  { bg: "#b8bfe8", text: "#433E6F" },
  viewer:  { bg: "#8A94D4", text: "#ffffff" },
};

function RoleBadge({ role }: { role: string }) {
  const colors = ROLE_COLORS[role.toLowerCase()] ?? { bg: "#8A94D4", text: "#ffffff" };
  return (
    <Badge
      variant="secondary"
      className="w-fit"
      style={{ backgroundColor: colors.bg, color: colors.text, borderColor: colors.bg }}
    >
      {role}
    </Badge>
  );
}

const DEMO_MEMBERS = [
  {
    user_id: "demo-1",
    name: "Alex Morgan",
    email: "alex.morgan@techmail.com",
    role: "admin",
    avatar: "https://randomuser.me/api/portraits/women/44.jpg",
  },
  {
    user_id: "demo-2",
    name: "Sam Chen",
    email: "sam.chen@techmail.com",
    role: "member",
    avatar: "https://randomuser.me/api/portraits/men/32.jpg",
  },
  {
    user_id: "demo-3",
    name: "Jordan Lee",
    email: "jordan.lee@techmail.com",
    role: "member",
    avatar: "https://randomuser.me/api/portraits/women/68.jpg",
  },
  {
    user_id: "demo-4",
    name: "Marcus Reid",
    email: "marcus.reid@techmail.com",
    role: "viewer",
    avatar: "https://randomuser.me/api/portraits/men/75.jpg",
  },
];

export default function TeamPage() {
  const { team, teamLoading } = useDashboardData();
  const { members, loading: membersLoading } = useTeamMembers(team?.id);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [demoMode, setDemoMode] = useState(false);

  const loading = teamLoading || membersLoading;

  const activeMembers = demoMode ? DEMO_MEMBERS : members;
  const filtered = activeMembers.filter((m) =>
    m.email?.toLowerCase().includes(search.toLowerCase())
  );

  const ViewToggleBtn = ({
    mode,
    children,
  }: {
    mode: "grid" | "list";
    children: React.ReactNode;
  }) => (
    <button
      onClick={() => setViewMode(mode)}
      style={{
        border: viewMode === mode ? "1px solid var(--foreground)" : "1px solid var(--border)",
        background: "transparent",
        padding: "6px 7px",
        cursor: "pointer",
        color: "var(--foreground)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {children}
    </button>
  );

  return (
    <div style={{ padding: "15px 30px 30px 30px" }}>
      {/* Eyebrow */}
      <div className="flex items-center justify-between mb-[30px]">
        <p className="eyebrow-sm text-ink-muted">TEAM MANAGEMENT</p>
        {process.env.NODE_ENV === "development" && (
          <button
            onClick={() => setDemoMode((d) => !d)}
            style={{
              fontFamily: "Supply",
              fontSize: "10px",
              letterSpacing: "0.05em",
              padding: "5px 10px",
              border: "1px solid",
              borderColor: demoMode ? "#222121" : "var(--border)",
              background: demoMode ? "#222121" : "transparent",
              color: demoMode ? "white" : "var(--muted-foreground)",
              cursor: "pointer",
            }}
          >
            DEMO {demoMode ? "ON" : "OFF"}
          </button>
        )}
      </div>

      {/* Heading */}
      <h1
        className="font-dot-gothic leading-none"
        style={{ fontSize: "38px", marginBottom: "16px" }}
      >
        Your Team
      </h1>

      {/* Description */}
      <p className="text-sm text-ink-muted" style={{ marginBottom: "30px" }}>
        Manage your team members and their access to the platform. Add or remove
        members and control their roles and app permissions.
      </p>

      {/* Members section header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
        }}
      >
        <span className="eyebrow-sm">Members</span>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* Search */}
          <div style={{ position: "relative" }}>
            <Search
              size={13}
              style={{
                position: "absolute",
                left: 10,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--muted-foreground)",
                pointerEvents: "none",
              }}
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member..."
              style={{
                border: "1px solid var(--border)",
                background: "var(--background)",
                color: "var(--foreground)",
                fontFamily: "NeueMontreal",
                fontSize: "13px",
                padding: "7px 12px 7px 30px",
                outline: "none",
                width: "200px",
              }}
            />
          </div>

          {/* Invite button */}
          <Button
            data-track-event="cta_click"
            data-track-label="invite_member"
            data-track-section="team"
          >
            INVITE MEMBER +
          </Button>

          {/* View toggles */}
          <ViewToggleBtn mode="list">
            <List size={14} />
          </ViewToggleBtn>
          <ViewToggleBtn mode="grid">
            <LayoutGrid size={14} />
          </ViewToggleBtn>
        </div>
      </div>

      {/* Black divider */}
      <div style={{ height: "1px", backgroundColor: "#222121", marginBottom: "20px" }} />

      {/* Content */}
      {loading ? (
        <Skeleton className="h-[180px] w-full" />
      ) : activeMembers.length === 0 ? (
        /* Empty state banner */
        <div
          style={{
            backgroundImage: "url('/img/backgrounds/bg-carousel-3.webp')",
            backgroundSize: "100% 100%",
            padding: "40px 30px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            minHeight: "180px",
          }}
        >
          <div>
            <h2
              style={{
                fontSize: "28px",
                fontFamily: "NeueMontreal",
                fontWeight: 400,
                color: "white",
                marginBottom: "8px",
                lineHeight: 1.2,
              }}
            >
              No Team Members Yet
            </h2>
            <p
              style={{
                fontSize: "14px",
                color: "rgba(255,255,255,0.75)",
                fontFamily: "NeueMontreal",
              }}
            >
              No members found in this workspace.
            </p>
          </div>
          <div
            style={{
              width: 52,
              height: 52,
              border: "1.5px solid rgba(255,255,255,0.55)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <User size={24} color="rgba(255,255,255,0.8)" strokeWidth={1.5} />
          </div>
        </div>
      ) : viewMode === "grid" ? (
        /* Grid view */
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "0",
          }}
        >
          {filtered.map((member) => {
            const name = "name" in member && member.name ? (member.name as string) : (member.email ?? "?");
            const avatar = "avatar" in member ? (member.avatar as string) : undefined;
            return (
              <div
                key={member.user_id}
                className="bg-canvas"
                style={{ display: "flex", flexDirection: "column" }}
              >
                {/* Photo / initials header */}
                <div style={{ width: "100%", height: "245px", overflow: "hidden", flexShrink: 0, background: "#d4cfc9" }}>
                  {avatar ? (
                    <img
                      src={avatar}
                      alt={name}
                      style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "center top", display: "block" }}
                      onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                    />
                  ) : (
                    <div style={{
                      width: "100%", height: "100%", background: "#5b6fc4",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "32px", fontFamily: "Supply", color: "white", fontWeight: 500,
                    }}>
                      {getInitials(name)}
                    </div>
                  )}
                </div>
                {/* Card body */}
                <div className="bg-canvas" style={{ padding: "20px", display: "flex", flexDirection: "column" }}>
                  <p className="text-foreground" style={{ fontSize: "16px", fontFamily: "NeueMontreal", fontWeight: 500, lineHeight: 1.2, marginBottom: "6px" }}>{name}</p>
                  <p className="text-foreground" style={{ fontSize: "14px", fontFamily: "DotGothic16", fontWeight: 400, marginBottom: "16px" }}>{member.email}</p>
                  <div style={{ height: "1px", backgroundColor: "#222121", marginBottom: "14px" }} />
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <RoleBadge role={member.role ?? "member"} />
                    <button
                      style={{ background: "none", border: "none", cursor: "pointer", padding: "4px", color: "var(--muted-foreground)" }}
                      onClick={() => {}}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List view */
        <div>
          {/* Column headers */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr auto",
              padding: "0 0 10px 0",
              borderBottom: "1px solid var(--border)",
              gap: "16px",
            }}
          >
            <span className="eyebrow-sm text-ink-muted">Member</span>
            <span className="eyebrow-sm text-ink-muted">Email</span>
            <span className="eyebrow-sm text-ink-muted">Role</span>
            <span className="eyebrow-sm text-ink-muted" />
          </div>
          {filtered.map((member) => (
            <div
              key={member.user_id}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr auto",
                alignItems: "center",
                padding: "12px 0",
                borderBottom: "1px solid var(--border)",
                gap: "16px",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <Avatar
                  name={"name" in member && member.name ? (member.name as string) : (member.email ?? "?")}
                  avatar={"avatar" in member ? (member.avatar as string) : undefined}
                  size={28}
                />
                <span style={{ fontSize: "14px", fontFamily: "NeueMontreal", fontWeight: 500 }}>
                  {"name" in member && member.name ? (member.name as string) : (member.email ?? "?")}
                </span>
              </div>
              <span className="text-foreground" style={{ fontSize: "14px", fontFamily: "NeueMontreal", fontWeight: 400 }}>
                {member.email}
              </span>
              <RoleBadge role={member.role ?? "member"} />
              <span />
            </div>
          ))}
          {filtered.length === 0 && (
            <p className="text-ink-muted text-sm" style={{ padding: "20px 0" }}>
              No members match your search.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
