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
  onClick?: () => void;
}

const variantStyles = {
    approved: {
        bg: "bg-chart-3/10 dark:bg-chart-3/20",
        iconBg: "bg-chart-3/10",
        iconColor: "text-chart-3",
        countColor: "text-chart-3",
        subtitleColor: "text-chart-3/90 dark:text-chart-3/70",
    },
    ongoing: {
        bg: "bg-chart-2/10 dark:bg-chart-2/20",
        iconBg: "bg-chart-2/10",
        iconColor: "text-chart-2",
        countColor: "text-chart-2",
        subtitleColor: "text-chart-2/90 dark:text-chart-2/70",
    },
    available: {
        bg: "bg-chart-1/10 dark:bg-chart-1/20",
        iconBg: "bg-chart-1/10",
        iconColor: "text-chart-1",
        countColor: "text-chart-1",
        subtitleColor: "text-chart-1/90 dark:text-chart-1/70",
    },
    maintenance: {
        bg: "bg-destructive/10 dark:bg-destructive/20",
        iconBg: "bg-destructive/10",
        iconColor: "text-destructive",
        countColor: "text-destructive",
        subtitleColor: "text-destructive/90 dark:text-destructive/70",
    },
    requesting: {
        bg: "bg-chart-4/10 dark:bg-chart-4/20",
        iconBg: "bg-chart-4/10",
        iconColor: "text-chart-4",
        countColor: "text-chart-4",
        subtitleColor: "text-chart-4/90 dark:text-chart-4/70",
    },
}

export function BookingStatusCard({
  title,
  subtitle,
  count,
  icon: Icon,
  variant,
  items,
  onClick,
}: BookingStatusCardProps) {
  const styles = variantStyles[variant]

  return (
    <Card data-status={variant} className={cn("status-card flex flex-col rounded-lg p-2", onClick && "cursor-pointer transition-all hover:ring-1 hover:ring-primary/30")} onClick={onClick}>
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
