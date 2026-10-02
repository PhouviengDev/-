
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, ClipboardList, LayoutDashboard, Shield, History, Hand } from "lucide-react"

import { cn } from "@/lib/utils"
import { useAppContext } from "@/context/app-context"

const allNavItems = [
    { href: "/home", label: "ໜ້າຫຼັກ", icon: Home, roles: ['attendee', 'driver', 'reporter', 'approver'] },
    { href: "/activity", label: "ກິດຈະກໍາ", icon: History, roles: ['attendee', 'approver'] },
    { href: "/trip-management", label: "ການຮັບສົ່ງ", icon: ClipboardList, roles: ['driver', 'approver'] },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ['driver', 'reporter', 'approver'] },
    { href: "/admin", label: "Admin", icon: Shield, roles: ['approver'] },
]

export function MobileNav() {
  const pathname = usePathname()
  const { user, isApprover, isAttendee, isDriver, isReporter } = useAppContext();

  const getVisibleNavItems = () => {
    if (!user) return [];

    const userRoles: string[] = [];
    if (isApprover) userRoles.push('approver');
    if (isAttendee) userRoles.push('attendee');
    if (isDriver) userRoles.push('driver');
    if (isReporter) userRoles.push('reporter');
    
    // Approver sees all roles they have, others see their specific role menus
    if (isApprover) {
       return allNavItems.filter(item => item.roles.some(role => userRoles.includes(role)));
    }
    
    return allNavItems.filter(item => item.roles.some(role => userRoles.includes(role) && role !== 'approver'));
  };

  const visibleNavItems = getVisibleNavItems();
  
  if (!user) {
    return (
        <div className="glass-nav fixed left-3 right-3 z-50 rounded-[1.75rem] border" style={{ bottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}>
            <div className="grid h-16 grid-cols-1 items-center">
                 <Link
                    href="/welcome"
                    className="flex h-full flex-col items-center justify-center gap-0.5 text-[10px] text-muted-foreground transition-colors hover:text-primary"
                >
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-[0_0_18px_hsl(var(--primary)/0.2)]">
                      <Hand className="h-5 w-5" />
                    </span>
                    <span>Welcome</span>
                </Link>
            </div>
        </div>
    )
  }
  
  return (
    <div className="glass-nav fixed left-3 right-3 z-50 rounded-[1.75rem] border" style={{ bottom: "calc(0.5rem + env(safe-area-inset-bottom))" }}>
      <div className={cn(
        "grid h-16 items-center",
        {
            'grid-cols-1': visibleNavItems.length === 1,
            'grid-cols-2': visibleNavItems.length === 2,
            'grid-cols-3': visibleNavItems.length === 3,
            'grid-cols-4': visibleNavItems.length === 4,
            'grid-cols-5': visibleNavItems.length === 5,
        }
      )}>
        {visibleNavItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex h-full flex-col items-center justify-center gap-0.5 text-[10px] text-muted-foreground transition-colors hover:text-primary",
                isActive && "text-primary"
              )}
            >
              <span className={cn(
                "flex h-8 w-8 items-center justify-center rounded-xl transition-all",
                isActive && "bg-primary/15 shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.25),0_0_18px_hsl(var(--primary)/0.22)]"
              )}>
                <item.icon className="h-5 w-5" />
              </span>
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
