"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Users, BarChart3, LogOut, ChevronUp } from "lucide-react";
import { useAuth } from "@/shared/lib/supabase/auth-context";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/shared/components/ui/avatar";
import { ThemeToggle } from "@/shared/components/theme-toggle/theme-toggle";
import { cn } from "@/shared/lib/utils";

const NAV_ITEMS = [
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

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

export function AdminSidebar() {
  const pathname = usePathname();
  const { user, signOut } = useAuth();

  const userEmail = user?.email || "";
  const userFullName =
    user?.user_metadata?.full_name || user?.user_metadata?.name || null;
  const userInitials = getInitials(userFullName, userEmail);
  const userAvatarUrl =
    user?.user_metadata?.avatar_url || user?.user_metadata?.picture || null;

  return (
    <Sidebar>
      <SidebarHeader className="p-4 space-y-3">
        <Link href="/admin" className="flex items-center gap-2">
          <Image
            src="/img/logo/full-white.svg"
            alt="Nixtla"
            className="h-5 w-auto invert dark:invert-0"
            width={0}
            height={0}
          />
          <span className="text-xs font-mono uppercase text-ink-muted">
            Admin
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-4">
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <SidebarMenuItem key={item.href}>
                    <Link
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 h-10 text-sm font-medium transition-colors w-full",
                        isActive
                          ? "bg-alt text-canvas"
                          : "text-ink hover:bg-hover"
                      )}
                    >
                      <item.icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-4 space-y-2">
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
            <DropdownMenuItem variant="destructive" onClick={signOut}>
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
