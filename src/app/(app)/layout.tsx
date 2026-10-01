
"use client";

import { MobileNav } from "@/components/layout/mobile-nav";
import { SidebarNav } from "@/components/layout/sidebar-nav";
import { AppProvider, useAppContext } from "@/context/app-context";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { onForegroundMessage } from "@/lib/firebase-messaging";
import { useToast } from "@/hooks/use-toast";
import { usePathname, useRouter } from "next/navigation";
import { PushNotificationSetup } from "@/components/push-notification-setup";
import { ToastAction } from "@/components/ui/toast";

/**
 * AuthGuard Component
 * Acts as the definitive authority for client-side navigation based on auth state.
 */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loadingAuth } = useAppContext();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loadingAuth) return;

    // Redirect unauthenticated users to welcome
    if (!user && pathname !== '/welcome') {
      router.replace('/welcome');
    } 
    // Redirect authenticated users away from welcome
    else if (user && pathname === '/welcome') {
      router.replace('/home');
    }
  }, [user, loadingAuth, pathname, router]);

  // Show loading spinner for protected routes when auth is still initializing.
  // We allow the welcome page to render instantly so the Sign In button is visible.
  if (loadingAuth && pathname !== '/welcome') {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
          <p className="text-sm font-medium text-muted-foreground animate-pulse">ກຳລັງກວດສອບສິດ...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function NotificationHandler({ children }: { children: React.ReactNode }) {
  const { toast } = useToast();
  const { user } = useAppContext();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;

    const clearAppBadge = () => {
      if (document.visibilityState !== "visible") return;

      const badgeNavigator = navigator as Navigator & {
        clearAppBadge?: () => Promise<void>;
      };
      void badgeNavigator.clearAppBadge?.().catch(() => {});
    };

    clearAppBadge();
    document.addEventListener("visibilitychange", clearAppBadge);

    const unsubscribe = onForegroundMessage((payload) => {
      console.log("Foreground message received:", payload);
      if (payload.notification) {
        const targetUrl = payload.data?.url || "/activity";
        toast({
          title: payload.notification.title,
          description: payload.notification.body,
          duration: 15000,
          action: (
            <ToastAction altText="View notification" onClick={() => router.push(targetUrl)}>
              View
            </ToastAction>
          ),
        });
      }
    });

    return () => {
      document.removeEventListener("visibilitychange", clearAppBadge);
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, [router, user, toast]);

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
        <div className={cn("min-h-screen w-full bg-background flex flex-col", !isWelcomePage && "app-shell-premium")}>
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
              !isWelcomePage ? "pb-24 md:pb-0" : "pb-0"
            )}
          >
            <div className={cn("container mx-auto", !isWelcomePage ? "px-3 py-3 sm:p-6 lg:p-8" : "p-0")}>
              {!isWelcomePage && <PushNotificationSetup />}
              <NotificationHandler>{children}</NotificationHandler>
            </div>
          </main>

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
