
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, ClipboardList, LayoutDashboard, Shield, History, User, Hand } from "lucide-react"

import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { UserProfile } from "./user-profile"
import { Button } from "../ui/button"
import { useAppContext } from "@/context/app-context"

const allNavItems = [
    { href: "/home", label: "ໜ້າຫຼັກ", icon: Home, roles: ['attendee', 'driver', 'reporter', 'approver'] },
    { href: "/activity", label: "ກິດຈະກໍາ", icon: History, roles: ['attendee', 'approver'] },
    { href: "/trip-management", label: "ການຮັບສົ່ງ", icon: ClipboardList, roles: ['driver', 'approver'] },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ['reporter', 'approver'] },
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
        <div className="fixed bottom-0 left-0 z-50 w-full border-t bg-card">
            <div className="grid h-16 grid-cols-1 items-center">
                 <Link
                    href="/welcome"
                    className="flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary"
                >
                    <Hand className="h-5 w-5" />
                    <span>Welcome</span>
                </Link>
            </div>
        </div>
    )
  }
  
  return (
    <div className="fixed bottom-0 left-0 z-50 w-full border-t bg-card">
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
                "flex flex-col items-center justify-center gap-1 text-xs text-muted-foreground transition-colors hover:text-primary",
                isActive && "text-primary"
              )}
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
