
"use client";

import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { AppProvider, useAppContext } from "@/context/app-context";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { onForegroundMessage } from "@/lib/firebase-messaging";
import { useToast } from "@/hooks/use-toast";

function NotificationHandler({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const { user } = useAppContext();

  useEffect(() => {
    if (!user) return;

    const unsubscribe = onForegroundMessage((payload) => {
      console.log("Foreground message received:", payload);
      if (payload.notification) {
        toast({
          title: payload.notification.title,
          description: payload.notification.body,
        });
      }
    });

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [user, toast]);

  return <>{children}</>;
}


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
            {isClient ? <NotificationHandler>{children}</NotificationHandler> : null}
          </div>
        </main>
        <div className="md:hidden">
          {isClient && <MobileNav />}
        </div>
      </div>
    </AppProvider>
  );
}
