import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-150 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#0A0A0A] text-white hover:bg-[#2a2a2a] shadow-sm",
        destructive:
          "bg-red-50 border border-red-200 text-red-600 hover:bg-red-100",
        outline:
          "border border-[#E0E0DD] bg-white text-[#0A0A0A] hover:bg-[#F7F7F5] shadow-sm",
        secondary:
          "bg-[#F2F2F0] text-[#0A0A0A] hover:bg-[#E8E8E5]",
        ghost:
          "bg-transparent text-[#6B6B6B] hover:text-[#0A0A0A] hover:bg-[#F2F2F0]",
        link:
          "text-[#0A0A0A] underline-offset-4 hover:underline bg-transparent",
        gold:
          "bg-[#e8c547] text-[#0A0A0A] hover:bg-[#f0d060] shadow-sm font-semibold",
      },
      size: {
        default: "h-9 px-4 py-2 text-[13px]",
        sm: "h-7 px-3 text-xs",
        lg: "h-10 px-5 text-sm",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

const Button = React.forwardRef(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button"
  return (
    <Comp
      className={cn(buttonVariants({ variant, size, className }))}
      ref={ref}
      {...props}
    />
  );
})
Button.displayName = "Button"

export { Button, buttonVariants }