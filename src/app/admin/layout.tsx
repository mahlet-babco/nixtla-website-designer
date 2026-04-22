import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/shared/components/ui/sidebar";
import { AdminGate } from "@/modules/dashboard";
import { AdminSidebar } from "@/modules/admin";
import type { ReactNode } from "react";

export const metadata = {
  title: {
    template: "%s | Nixtla Admin",
    default: "Admin | Nixtla",
  },
  description: "Nixtla admin panel for internal team management",
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div data-layout="no-navbar">
      <AdminGate>
        <SidebarProvider>
          <AdminSidebar />
          <SidebarInset>
            <header className="flex items-center gap-2 p-4 border-b">
              <SidebarTrigger className="hover:bg-ink-muted/10" />
            </header>
            <main className="flex-1 overflow-hidden p-6">{children}</main>
          </SidebarInset>
        </SidebarProvider>
      </AdminGate>
    </div>
  );
}
