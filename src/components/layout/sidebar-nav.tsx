
"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Car, Home, ClipboardList, LayoutDashboard, Shield, History, PanelLeftClose, PanelRightClose, Hand } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { UserProfile } from "./user-profile"
import { useAppContext } from "@/context/app-context"
import { Button } from "@/components/ui/button"

import { cn } from "@/lib/utils"

const allNavItems = [
    { href: "/home", label: "ໜ້າຫຼັກ", icon: Home, roles: ['attendee', 'driver', 'reporter', 'approver'] },
    { href: "/activity", label: "ກິດຈະກໍາ", icon: History, roles: ['attendee', 'approver'] },
    { href: "/trip-management", label: "ການຮັບສົ່ງ", icon: ClipboardList, roles: ['driver', 'approver'] },
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, roles: ['reporter', 'approver'] },
    { href: "/admin", label: "Admin", icon: Shield, roles: ['approver'] },
]

type SidebarNavProps = {
  isCollapsed: boolean;
  onToggle: () => void;
}

export function SidebarNav({ isCollapsed, onToggle }: SidebarNavProps) {
  const pathname = usePathname()
  const { user, isApprover, isAttendee, isDriver, isReporter } = useAppContext();

  const getVisibleNavItems = () => {
    if (!user) {
        return [{ href: "/welcome", label: "Welcome", icon: Hand, roles:[] }];
    }

    const userRoles: string[] = [];
    if (isApprover) userRoles.push('approver');
    if (isAttendee) userRoles.push('attendee');
    if (isDriver) userRoles.push('driver');
    if (isReporter) userRoles.push('reporter');
    
    if (isApprover) {
       return allNavItems.filter(item => item.roles.some(role => userRoles.includes(role)));
    }
    
    return allNavItems.filter(item => item.roles.some(role => userRoles.includes(role) && role !== 'approver'));
  };

  const visibleNavItems = getVisibleNavItems();

  return (
    <div className={cn(
        "fixed left-0 top-0 h-full border-r bg-card shadow-sm transition-all duration-300 ease-in-out",
        isCollapsed ? "w-20" : "w-64"
    )}>
      <div className="flex h-full flex-col">
        <div className={cn("flex h-16 items-center border-b transition-all duration-300", isCollapsed ? "px-4 justify-center" : "px-6")}>
          <Link href="/home" className="flex items-center gap-2 font-semibold overflow-hidden">
          <Avatar className={cn("transition-all duration-300", isCollapsed ? "h-8 w-8" : "h-10 w-10")}>
            <AvatarImage
              src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg"
              alt="Logo"
            />
            <AvatarFallback>C</AvatarFallback>
          </Avatar>
            <span className={cn("font-headline text-xl whitespace-nowrap transition-opacity duration-200", isCollapsed && "opacity-0")}>CSE Vehicle</span>
          </Link>
        </div>
        <nav className={cn("flex-1 space-y-2 p-2", isCollapsed && "p-4")}>
          {visibleNavItems.map((item) => {
            const isActive = pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                  isActive && "bg-primary/10 text-primary",
                  isCollapsed && "justify-center"
                )}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                <span className={cn("transition-opacity", isCollapsed && "sr-only")}>{item.label}</span>
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto border-t p-4">
            <UserProfile isCollapsed={isCollapsed} />
        </div>
        <div className="absolute -right-4 top-16">
          <Button size="icon-sm" variant="outline" onClick={onToggle} className="rounded-full bg-card">
            {isCollapsed ? <PanelRightClose className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  )
}
