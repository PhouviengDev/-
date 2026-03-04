
"use client";

import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { AppProvider, useAppContext } from "@/context/app-context";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { onForegroundMessage } from "@/lib/firebase-messaging";
import { useToast } from "@/hooks/use-toast";
import { usePathname, useRouter } from "next/navigation";

/**
 * AuthGuard Component
 * Handles the application of role-based and authentication-based redirects on the client.
 */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loadingAuth } = useAppContext();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Only perform client-side redirects once loading is complete
    if (!loadingAuth) {
      if (!user && pathname !== '/welcome') {
        // Use window.location for hard redirect to sync cookies with middleware
        window.location.href = '/welcome';
      } else if (user && (pathname === '/welcome' || pathname === '/')) {
        window.location.href = '/home';
      }
    }
  }, [user, loadingAuth, pathname]);

  // Show a loading spinner during initial authentication check
  // EXCEPT when on the welcome page, to allow guest access to be instant
  if (loadingAuth && pathname !== '/welcome') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-sm font-medium text-muted-foreground animate-pulse">ກຳລັງກວດສອບສິດການນຳໃຊ້...</p>
        </div>
      </div>
    );
  }

  // If authenticated and on welcome, show a spinner while redirecting to avoid FOUC
  if (user && pathname === '/welcome') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
      </div>
    );
  }

  return <>{children}</>;
}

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
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(true);
  const pathname = usePathname();
  const isWelcomePage = pathname === '/welcome';

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  return (
    <AppProvider>
      <AuthGuard>
        <div className="min-h-screen w-full bg-background flex flex-col">
          {/* Only show navigation if NOT on the welcome page */}
          {!isWelcomePage && (
            <div className="hidden md:block">
              <SidebarNav 
                isCollapsed={isSidebarCollapsed}
                onToggle={toggleSidebar}
              />
            </div>
          )}
          
          <main 
            className={cn(
              "flex-1 transition-[padding-left] duration-300 ease-in-out",
              !isWelcomePage && (isSidebarCollapsed ? "md:pl-20" : "md:pl-64"),
              !isWelcomePage ? "pb-16 md:pb-0" : "pb-0"
            )}
          >
            <div className={cn("container mx-auto", !isWelcomePage ? "p-4 sm:p-6 lg:p-8" : "p-0")}>
              <NotificationHandler>{children}</NotificationHandler>
            </div>
          </main>

          {/* Only show mobile nav if NOT on the welcome page */}
          {!isWelcomePage && (
            <div className="md:hidden">
              <MobileNav />
            </div>
          )}
        </div>
      </AuthGuard>
    </AppProvider>
  );
}
