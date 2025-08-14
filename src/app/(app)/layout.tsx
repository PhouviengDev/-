
"use client";

import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { AppProvider } from "@/context/app-context";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isClient, setIsClient] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  return (
    <AppProvider>
      <div className="min-h-screen w-full bg-background">
        <div className="hidden md:block">
          <SidebarNav 
            isCollapsed={isSidebarCollapsed}
            onToggle={toggleSidebar}
          />
        </div>
        <main 
          className={cn(
            "pb-16 md:pb-0 transition-[padding-left] duration-300 ease-in-out",
            isSidebarCollapsed ? "md:pl-20" : "md:pl-64"
          )}
        >
          <div className="p-4 sm:p-6 lg:p-8">
            {isClient ? children : null}
          </div>
        </main>
        <div className="md:hidden">
          {isClient && <MobileNav />}
        </div>
      </div>
    </AppProvider>
  );
}
