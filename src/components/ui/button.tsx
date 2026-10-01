
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-full border text-sm font-medium ring-offset-background transition-[background-color,border-color,box-shadow,transform,opacity] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        default: "border-primary/25 bg-gradient-to-b from-primary/25 to-primary/15 text-primary shadow-[inset_0_1px_rgba(255,255,255,0.1),0_3px_8px_rgba(0,0,0,0.22)] hover:-translate-y-px hover:border-primary/40 hover:from-primary/30 hover:to-primary/20",
        destructive:
          "border-destructive/25 bg-destructive/10 text-destructive shadow-[inset_0_1px_rgba(255,255,255,0.08),0_3px_8px_rgba(0,0,0,0.18)] hover:bg-destructive/15",
        outline:
          "border-white/15 bg-gradient-to-b from-white/10 to-white/[0.04] text-foreground shadow-[inset_0_1px_rgba(255,255,255,0.1),0_3px_8px_rgba(0,0,0,0.18)] hover:-translate-y-px hover:border-white/25 hover:bg-white/10",
        secondary:
          "border-white/10 bg-gradient-to-b from-secondary/80 to-secondary/55 text-secondary-foreground shadow-[inset_0_1px_rgba(255,255,255,0.08),0_3px_8px_rgba(0,0,0,0.18)] hover:border-white/20 hover:from-secondary hover:to-secondary/70",
        ghost: "border-transparent text-muted-foreground shadow-none hover:bg-white/[0.06] hover:text-primary",
        link: "border-transparent text-primary shadow-none underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        xs: "h-8 px-2 text-xs",
        lg: "h-11 px-8",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
