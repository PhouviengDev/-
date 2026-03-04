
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
 * Serves as the primary authority for client-side authentication state.
 */
function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loadingAuth } = useAppContext();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loadingAuth) return;

    // Handle protected route access
    if (!user && pathname !== '/welcome') {
      // Force a hard reload to /welcome to ensure the middleware/cookie is synced
      window.location.href = '/welcome';
    } 
    // Handle "already logged in" redirect away from welcome
    else if (user && (pathname === '/welcome' || pathname === '/')) {
      // Use standard router for a smooth transition to home
      router.replace('/home');
    }
  }, [user, loadingAuth, pathname, router]);

  // 1. Initial Load: Show a spinner for private routes while checking auth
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

  // 2. Transition State: If authenticated and on welcome, show a spinner while the router.replace finishes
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
