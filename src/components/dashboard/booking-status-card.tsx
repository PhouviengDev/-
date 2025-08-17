
"use client"

import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

type BookingStatusCardProps = {
  title: string
  subtitle: string
  count: number
  icon: LucideIcon
  variant: "approved" | "ongoing" | "available" | "maintenance" | "requesting"
  items: string[]
}

const variantStyles = {
  approved: {
    bg: "bg-green-100 dark:bg-green-900/30",
    iconBg: "bg-green-500",
    iconColor: "text-white",
    countColor: "text-green-600 dark:text-green-400",
    subtitleColor: "text-green-700 dark:text-green-300",
  },
  ongoing: {
    bg: "bg-orange-100 dark:bg-orange-900/30",
    iconBg: "bg-orange-500",
    iconColor: "text-white",
    countColor: "text-orange-600 dark:text-orange-400",
    subtitleColor: "text-orange-700 dark:text-orange-300",
  },
  available: {
    bg: "bg-blue-100 dark:bg-blue-900/30",
    iconBg: "bg-blue-500",
    iconColor: "text-white",
    countColor: "text-blue-600 dark:text-blue-400",
    subtitleColor: "text-blue-700 dark:text-blue-300",
  },
  maintenance: {
    bg: "bg-red-100 dark:bg-red-900/30",
    iconBg: "bg-red-500",
    iconColor: "text-white",
    countColor: "text-red-600 dark:text-red-400",
    subtitleColor: "text-red-700 dark:text-red-300",
  },
  requesting: {
    bg: "bg-yellow-100 dark:bg-yellow-900/30",
    iconBg: "bg-yellow-500",
    iconColor: "text-white",
    countColor: "text-yellow-600 dark:text-yellow-400",
    subtitleColor: "text-yellow-700 dark:text-yellow-300",
  },
}

export function BookingStatusCard({
  title,
  subtitle,
  count,
  icon: Icon,
  variant,
  items,
}: BookingStatusCardProps) {
  const styles = variantStyles[variant]

  return (
    <Card className={cn("p-2 rounded-lg shadow-sm flex flex-col", styles.bg)}>
      <CardContent className="p-0 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={cn(
              "flex h-[24px] w-[24px] items-center justify-center rounded-md",
              styles.iconBg
            )}
          >
            <Icon className={cn("h-[14px] w-[14px]", styles.iconColor)} />
          </div>
          <div>
            <p className="font-semibold text-xs text-card-foreground">{title}</p>
            {subtitle && <p className={cn("text-[11px]", styles.subtitleColor)}>{subtitle}</p>}
          </div>
        </div>
        <p className={cn("text-lg font-bold", styles.countColor)}>
          {count}
        </p>
      </CardContent>
      {items.length > 0 && (
        <ScrollArea className="h-12 mt-1.5 pt-1.5 border-t">
          <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1 pr-2">
            {items.map((item, index) => (
              <li key={index} className="truncate">{item}</li>
            ))}
          </ul>
        </ScrollArea>
      )}
    </Card>
  )
}
