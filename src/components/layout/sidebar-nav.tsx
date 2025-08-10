
"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Car, Home, ClipboardList, LayoutDashboard, Shield, History } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { UserProfile } from "./user-profile"
import { useAppContext } from "@/context/app-context"

import { cn } from "@/lib/utils"

const navItems = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/activity", label: "Activity", icon: History },
  { href: "/trip-management", label: "Driving", icon: ClipboardList },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
]

const adminNavItem = { href: "/admin", label: "Admin", icon: Shield };

export function SidebarNav() {
  const pathname = usePathname()
  const { isApprover } = useAppContext();

  const allNavItems = isApprover ? [...navItems, adminNavItem] : navItems;

  return (
    <div className="fixed left-0 top-0 h-full w-64 border-r bg-card shadow-sm">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center justify-center border-b px-6">
          <Link href="/home" className="flex items-center gap-2 font-semibold">
          <Avatar className="h-12 w-12">
            <AvatarImage
              src="https://res.cloudinary.com/dde9imf5w/image/upload/v1754448818/CSE_Logo_none_Letter_h4iy8i.jpg"
              alt="Logo"
            />
            <AvatarFallback>C</AvatarFallback>
          </Avatar>
            <span className="font-headline text-xl">CSE Vehicle</span>
          </Link>
        </div>
        <nav className="flex-1 space-y-2 p-4">
          {allNavItems.map((item) => {
            const isActive = pathname.startsWith(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-muted-foreground transition-all hover:text-primary",
                  isActive && "bg-primary/10 text-primary"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.href === '/dashboard' ? 'ໜ້າ Dashboard' : item.label}
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto border-t p-4">
            <UserProfile />
        </div>
      </div>
    </div>
  )
}
