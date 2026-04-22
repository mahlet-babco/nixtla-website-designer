import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/shared/components/ui/sidebar";
import {
  AuthGate,
  DashboardSidebar,
  IntercomWidget,
} from "@/modules/dashboard";
import { DashboardDataProvider } from "@/shared/context/dashboard-data-context";
import type { ReactNode } from "react";

export const metadata = {
  title: {
    template: "%s | Nixtla Dashboard",
    default: "Dashboard | Nixtla",
  },
  description: "Nixtla dashboard for managing API keys, usage, and billing",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div data-layout="no-navbar">
      <AuthGate>
        <DashboardDataProvider>
          <SidebarProvider>
            <DashboardSidebar />
            <SidebarInset>
              <header className="flex items-center gap-2 p-4 border-b lg:hidden">
                <SidebarTrigger className="hover:bg-hover" />
              </header>
              <main className="flex flex-col flex-1 min-h-0 overflow-y-auto">{children}</main>
            </SidebarInset>
          </SidebarProvider>
          <IntercomWidget />
        </DashboardDataProvider>
      </AuthGate>
    </div>
  );
}
