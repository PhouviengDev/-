
"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, ClipboardList, LayoutDashboard, Shield, History, User, Hand } from "lucide-react"

import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover"
import { UserProfile } from "./user-profile"
import { Button } from "../ui/button"
import { useAppContext } from "@/context/app-context"

const navItems = [
    { href: "/home", label: "ໜ້າຫຼັກ", icon: Home, requiresAuth: true },
    { href: "/activity", label: "ກິດຈະກໍາ", icon: History, requiresAuth: true },
    { href: "/trip-management", label: "ການເດີນລົດ", icon: ClipboardList, requiresAuth: true },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, requiresAuth: true },
]
  
const adminNavItem = { href: "/admin", label: "Admin", icon: Shield, requiresAuth: true };
const welcomeNavItem = { href: "/welcome", label: "Welcome", icon: Hand, requiresAuth: false };

export function MobileNav() {
  const pathname = usePathname()
  const { user, isApprover } = useAppContext();

  const getNavItems = () => {
    let items = user ? [...navItems] : [welcomeNavItem];
    if (user && isApprover) {
      if (!items.some(item => item.href === adminNavItem.href)) {
        items.push(adminNavItem);
      }
    }
    return items.filter(item => (item.requiresAuth && user) || (!item.requiresAuth && !user));
  }

  const allNavItems = getNavItems();
  
  return (
    <div className="fixed bottom-0 left-0 z-50 w-full border-t bg-card">
      <div className={cn(
        "grid h-16 items-center",
        {
            'grid-cols-1': allNavItems.length === 1,
            'grid-cols-2': allNavItems.length === 2,
            'grid-cols-3': allNavItems.length === 3,
            'grid-cols-4': allNavItems.length === 4,
            'grid-cols-5': allNavItems.length === 5,
        }
      )}>
        {allNavItems.map((item) => {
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
