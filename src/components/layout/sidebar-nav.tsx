"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { Car, Home, Bell, LayoutDashboard, Shield, History } from "lucide-react"

import { cn } from "@/lib/utils"

const navItems = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/activity", label: "Activity", icon: History },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin", label: "Admin", icon: Shield },
]

export function SidebarNav() {
  const pathname = usePathname()

  return (
    <div className="fixed left-0 top-0 h-full w-64 border-r bg-card shadow-sm">
      <div className="flex h-full flex-col">
        <div className="flex h-16 items-center border-b px-6">
          <Link href="/home" className="flex items-center gap-2 font-semibold">
            <Image src="/logo.png" alt="Logo" width={32} height={32} />
            <span className="font-headline text-xl">VehicleBook</span>
          </Link>
        </div>
        <nav className="flex-1 space-y-2 p-4">
          {navItems.map((item) => {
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
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="mt-auto border-t p-4">
          <div className="flex items-center gap-3">
             {/* User profile section can go here */}
          </div>
        </div>
      </div>
    </div>
  )
}
