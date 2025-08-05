
"use client"

import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import type { LucideIcon } from "lucide-react"

type BookingStatusCardProps = {
  title: string
  subtitle: string
  count: number
  icon: LucideIcon
  variant: "approved" | "ongoing"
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
}

export function BookingStatusCard({
  title,
  subtitle,
  count,
  icon: Icon,
  variant,
}: BookingStatusCardProps) {
  const styles = variantStyles[variant]

  return (
    <Card className={cn("p-4 rounded-lg shadow-sm", styles.bg)}>
      <CardContent className="p-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              "flex h-10 w-10 items-center justify-center rounded-lg",
              styles.iconBg
            )}
          >
            <Icon className={cn("h-6 w-6", styles.iconColor)} />
          </div>
          <div>
            <p className="font-semibold text-card-foreground">{title}</p>
            <p className={cn("text-sm", styles.subtitleColor)}>{subtitle}</p>
          </div>
        </div>
        <p className={cn("text-3xl font-bold", styles.countColor)}>
          {count}
        </p>
      </CardContent>
    </Card>
  )
}
