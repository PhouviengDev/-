import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring/50 focus:ring-offset-0",
  {
    variants: {
      variant: {
        default:
          "border-primary/20 bg-primary/[0.09] text-primary",
        secondary:
          "border-white/[0.12] bg-white/[0.07] text-secondary-foreground",
        destructive:
          "border-destructive/20 bg-destructive/[0.09] text-destructive hover:bg-destructive/[0.14]",
        outline: "border-white/[0.14] bg-white/[0.04] text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  )
}

export { Badge, badgeVariants }
