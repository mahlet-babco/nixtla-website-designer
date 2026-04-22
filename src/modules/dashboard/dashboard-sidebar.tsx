"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
} from "@/shared/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Button } from "@/shared/components/ui/button";
import {
  Key,
  CreditCard,
  Play,
  BarChart3,
  ChevronDown,
  ChevronUp,
  User,
  Users,
  LogOut,
  Building2,
  ExternalLink,
  CirclePlay,
  MessageCircle,
  Star,
  GitCompare,
  Bot,
} from "lucide-react";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import { useDashboardData } from "@/shared/context/dashboard-data-context";
import { useIsNixtlaUser } from "@/shared/hooks/use-is-nixtla-user";
import { UsageProgressBar } from "@/modules/dashboard/usage-progress-bar";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/components/ui/avatar";
import { ThemeToggle } from "@/shared/components/theme-toggle/theme-toggle";
import { cn } from "@/shared/lib/utils";
import { ScrambleText } from "@/shared/hooks/use-scramble";

declare global {
  interface Window {
    G2WriteAReview?: string;
    g2?: ((...args: unknown[]) => void) & { q?: unknown[][] };
  }
}

const REVIEW_DISMISSED_KEY = "reviewModalDismissed";

/**
 * Loads the G2 "Write a Review" entry script once and initialises the
 * widget into a hidden container.  Returns a stable function that
 * programmatically clicks the G2-injected button.
 */
function useG2Review() {
  const containerRef = useRef<HTMLDivElement>(null);
  const scriptLoadedRef = useRef(false);

  // Load script + initialise widget (once)
  useEffect(() => {
    if (scriptLoadedRef.current || !containerRef.current) return;
    scriptLoadedRef.current = true;

    window.G2WriteAReview = "g2";
    window.g2 =
      window.g2 ||
      Object.assign(
        function (...args: unknown[]) {
          (window.g2!.q = window.g2!.q || []).push(args);
        },
        { q: [] as unknown[][] }
      );

    const script = document.createElement("script");
    script.id = "g2-write-a-review-script";
    script.async = true;
    script.defer = true;
    script.src = "https://www.g2.com/assets/write_a_review_entry.js";
    document.head.appendChild(script);

    // Queue the widget init — the script will process it once loaded
    if (typeof window.g2 === "function") {
      window.g2("write-a-review", {
        productSlug: "nixtla",
        host: "https://www.g2.com",
        element: containerRef.current,
        buttonText: "Leave a Review on G2",
        buttonColor: "#FFF",
        buttonHoverColor: "#888",
        buttonTextColor: "#000",
      });
    }
  }, []);

  /** Programmatically click the G2-injected link/button */
  const triggerG2Review = useCallback(() => {
    if (!containerRef.current) return;
    const g2Button = containerRef.current.querySelector(
      "a, button"
    ) as HTMLElement | null;
    if (g2Button) {
      g2Button.click();
    } else {
      // Script hasn't rendered yet — retry after a short delay
      setTimeout(() => {
        const btn = containerRef.current?.querySelector(
          "a, button"
        ) as HTMLElement | null;
        btn?.click();
      }, 1000);
    }
  }, []);

  return { containerRef, triggerG2Review };
}

/** Derive initials: prefer first+last name, then first 2 chars of email */
function getInitials(fullName: string | null, email: string): string {
  if (fullName) {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }
  return email.split("@")[0].slice(0, 2).toUpperCase();
}

interface DashboardSidebarProps {
  basePath?: string;
  showTeamSelector?: boolean;
}

/**
 * Each link shows only a right-side icon:
 * - external links → ExternalLink arrow
 * - video / intercom → their own icon (CirclePlay / MessageCircle)
 */
const LEARN_MORE_LINKS = [
  {
    label: "GET STARTED",
    rightIcon: CirclePlay,
    action: "video" as const,
  },
  {
    label: "DOCUMENTATION",
    href: "https://docs.nixtla.io",
    rightIcon: ExternalLink,
    action: "external" as const,
  },
  {
    label: "BLOG",
    href: "https://www.nixtla.io/blog",
    rightIcon: ExternalLink,
    action: "external" as const,
  },
  {
    label: "CONTACT",
    rightIcon: MessageCircle,
    action: "intercom" as const,
  },
  {
    label: "LEAVE US A REVIEW",
    rightIcon: Star,
    action: "review" as const,
  },
];

export function DashboardSidebar({
  basePath = "/dashboard",
  showTeamSelector = true,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);

  const { containerRef: g2ContainerRef, triggerG2Review } = useG2Review();

  const navItems = [
    { href: `${basePath}/api-keys`, label: "API KEYS", icon: Key },
    {
      href: `${basePath}/pricing-billing`,
      label: "PRICING & BILLING",
      icon: CreditCard,
    },
    { href: `${basePath}/playground`, label: "PLAYGROUND", icon: Play },
    { href: `${basePath}/usage`, label: "USAGE", icon: BarChart3 },
  ];
  const { user, signOut } = useAuth();
  const { team, stats } = useDashboardData();
  const isNixtlaUser = useIsNixtlaUser();

  const userEmail = user?.email || "user@example.com";
  const userFullName =
    user?.user_metadata?.full_name || user?.user_metadata?.name || null;
  const userInitials = getInitials(userFullName, userEmail);
  const userAvatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;

  // ── Auto-show review modal for 20+ API calls ────────────────────
  useEffect(() => {
    if (!stats || stats.totalRequests < 20) return;
    const dismissed = localStorage.getItem(REVIEW_DISMISSED_KEY);
    if (!dismissed) {
      // Wrap in setTimeout to avoid cascading render warning in ESLint
      const timer = setTimeout(() => {
        setReviewModalOpen(true);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [stats]);

  /** Called when user closes the review modal (auto-prompted). */
  const handleReviewModalChange = useCallback((open: boolean) => {
    setReviewModalOpen(open);
    if (!open) {
      // Remember dismissal so the auto-prompt doesn't re-appear
      localStorage.setItem(REVIEW_DISMISSED_KEY, "true");
    }
  }, []);

  const handleLearnMoreClick = (link: (typeof LEARN_MORE_LINKS)[number]) => {
    if (link.action === "video") {
      setVideoModalOpen(true);
    } else if (link.action === "review") {
      // Nav click → open G2 review form directly (skip prompt modal)
      triggerG2Review();
    } else if (link.action === "intercom") {
      if (typeof window !== "undefined" && window.Intercom) {
        window.Intercom("show");
      }
    }
  };

  return (
    <>
      {/* Hidden G2 container – always mounted so the script can render */}
      <div ref={g2ContainerRef} className="hidden" />

      <Sidebar style={{ "--sidebar-border": "#e2dfd9" } as React.CSSProperties}>
        {/* Logo */}
        <SidebarHeader className="p-4 space-y-3">
          <Link href="/" className="flex items-center gap-2">
            <Image
              src="/img/logo/full-white.svg"
              alt="Nixtla"
              className="h-5 w-auto invert dark:invert-0"
              width={0}
              height={0}
            />
          </Link>

          {/* Team selector */}
          {showTeamSelector && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex w-full items-center gap-2 rounded-md border px-3 py-2 text-sm font-sans normal-case hover:bg-hover transition-colors">
                  <Building2 className="h-4 w-4" />
                  <span className="flex-1 text-left">Personal</span>
                  <ChevronDown className="h-4 w-4 text-ink-muted" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-(--radix-dropdown-menu-trigger-width)"
              >
                <DropdownMenuItem>Personal</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </SidebarHeader>

        {/* Navigation */}
        <SidebarContent>
          <SidebarGroup className="px-4">
            <SidebarGroupContent>
              <SidebarMenu className="gap-0">
                {navItems.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <SidebarMenuItem key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 h-[29px] font-mono text-xs transition-colors w-full",
                          isActive
                            ? "bg-alt text-canvas"
                            : "text-ink hover:bg-hover"
                        )}
                        onMouseEnter={() => setHoveredNav(item.href)}
                        onMouseLeave={() => setHoveredNav(null)}
                      >
                        <item.icon className="h-3.5 w-3.5 shrink-0" />
                        <ScrambleText text={item.label} isActive={hoveredNav === item.href} />
                      </Link>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {/* Internal Tools — @nixtla.io only */}
          {isNixtlaUser && (
            <SidebarGroup className="px-4 mt-2">
              <p className="eyebrow-sm text-ink-muted mb-1 px-3">
                Internal Tools
              </p>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0">
                  {[
                    {
                      href: `${basePath}/model-comparison`,
                      label: "MODEL COMPARISON",
                      icon: GitCompare,
                    },
                    {
                      href: `${basePath}/forecast-chat`,
                      label: "FORECAST CHAT",
                      icon: Bot,
                    },
                  ].map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <SidebarMenuItem key={item.href}>
                        <Link
                          href={item.href}
                          className={cn(
                            "flex items-center gap-3 px-3 h-[29px] font-mono text-xs transition-colors w-full",
                            isActive
                              ? "bg-alt text-canvas"
                              : "text-ink hover:bg-hover"
                          )}
                        >
                          <item.icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          )}

          {/* Black divider between main nav and Learn More */}
          <div style={{ height: "1px", backgroundColor: "#222121", margin: "13px 12px" }} />

          {/* Learn More Links */}
          <SidebarGroup className="px-4">
            <p className="eyebrow-sm text-ink-muted mb-1 px-3">Learn More</p>
            <SidebarGroupContent>
              <SidebarMenu className="gap-0">
                {LEARN_MORE_LINKS.map((link) => {
                  const RightIcon = link.rightIcon;

                  if (link.action === "external") {
                    return (
                      <SidebarMenuItem key={link.label}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-3 px-3 h-[29px] font-mono text-xs text-ink hover:bg-hover transition-colors w-full"
                        >
                          <span className="flex-1">{link.label}</span>
                          <RightIcon className="h-3 w-3 text-ink-muted" />
                        </a>
                      </SidebarMenuItem>
                    );
                  }

                  return (
                    <SidebarMenuItem key={link.label}>
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => handleLearnMoreClick(link)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ")
                            handleLearnMoreClick(link);
                        }}
                        className="flex items-center gap-3 px-3 h-[29px] font-mono text-xs text-ink hover:bg-hover transition-colors w-full cursor-pointer"
                      >
                        <span className="flex-1 text-left">{link.label}</span>
                        <RightIcon className="h-3 w-3 text-ink-muted" />
                      </div>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>

            {/* Support email */}
            <a
              href="mailto:support@nixtla.io"
              className="flex items-center px-3 h-[29px] font-mono text-xs text-ink-muted hover:text-ink transition-colors mt-1"
            >
              support@nixtla.io
            </a>
          </SidebarGroup>
        </SidebarContent>

        {/* Footer: Usage + Theme toggle + Account */}
        <SidebarFooter className="px-4 pt-3 pb-4 space-y-[15px]">
          <button
            onClick={() => router.push(`${basePath}/usage`)}
            className="w-full border p-3 text-left font-sans normal-case transition-colors hover:bg-hover cursor-pointer"
          >
            <UsageProgressBar
              current={stats?.totalRequests ?? 0}
              max={stats?.maxRequests ?? 1000}
            />
          </button>

          <div className="w-full [&>button]:w-full [&>button]:mb-0">
            <ThemeToggle />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm font-sans normal-case hover:bg-hover transition-colors">
                <Avatar className="h-7 w-7">
                  {userAvatarUrl && (
                    <AvatarImage src={userAvatarUrl} alt={userEmail} />
                  )}
                  <AvatarFallback className="bg-ink-muted/20 text-ink text-xs font-medium">
                    {userInitials}
                  </AvatarFallback>
                </Avatar>
                <span className="flex-1 text-left truncate">
                  {userFullName && (
                    <span className="block text-sm font-medium truncate">
                      {userFullName}
                    </span>
                  )}
                  <span className="block text-xs text-ink-muted truncate">
                    {userEmail}
                  </span>
                </span>
                <ChevronUp className="h-4 w-4 text-ink-muted" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              side="top"
              align="start"
              className="w-(--radix-dropdown-menu-trigger-width)"
            >
              <DropdownMenuItem asChild>
                <Link href={`${basePath}/account`}>
                  <User className="mr-2 h-4 w-4" />
                  Account
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`${basePath}/team`}>
                  <Users className="mr-2 h-4 w-4" />
                  Team
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={signOut}>
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarFooter>
      </Sidebar>

      {/* Video Modal for Get Started */}
      <Dialog open={videoModalOpen} onOpenChange={setVideoModalOpen}>
        <DialogContent className="max-w-[90vw] sm:max-w-[90vw] max-h-[90vh] w-full p-0 overflow-hidden bg-black border-none [&>button]:text-white [&>button]:hover:opacity-70">
          <DialogTitle className="sr-only">Get Started with Nixtla</DialogTitle>
          <div className="aspect-video w-full">
            {videoModalOpen && (
              <iframe
                src="https://www.youtube.com/embed/9Dwa0SzctTU?autoplay=1"
                title="Get Started with Nixtla"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Review Modal – auto-shown for 20+ API calls */}
      <Dialog open={reviewModalOpen} onOpenChange={handleReviewModalChange}>
        <DialogContent className="sm:max-w-sm">
          <DialogTitle className="text-center">Enjoying Nixtla?</DialogTitle>
          <p className="text-center text-ink-muted text-sm">
            We&apos;d love to hear your feedback
          </p>
          <div className="flex justify-center pt-2">
            <Button
              variant="outline"
              size="sm"
              className="font-sans normal-case"
              onClick={() => {
                triggerG2Review();
                handleReviewModalChange(false);
              }}
            >
              <Star className="h-4 w-4" />
              Leave a Review on G2
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
