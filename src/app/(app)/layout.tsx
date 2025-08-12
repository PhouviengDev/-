
"use client";

import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { AppProvider } from "@/context/app-context";
import { useEffect, useState } from "react";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <AppProvider>
      <div className="min-h-screen w-full bg-background">
        <div className="hidden md:block">
          <SidebarNav />
        </div>
        <main className="pb-16 md:pl-64 md:pb-0">
          <div className="p-4 sm:p-6 lg:p-8">
            {isClient ? children : null}
          </div>
        </main>
        <div className="md:hidden">
          <MobileNav />
        </div>
      </div>
    </AppProvider>
  );
}
