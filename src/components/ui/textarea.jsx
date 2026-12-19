import * as React from "react"
import { cn } from "@/lib/utils"

const Textarea = React.forwardRef(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(
        "flex min-h-[80px] w-full rounded-lg border border-[#E0E0DD] bg-white px-3 py-2 text-sm text-[#0A0A0A] placeholder:text-[#ABABAB] shadow-sm transition-all duration-150 resize-none",
        "focus:outline-none focus:border-[#0A0A0A] focus:ring-2 focus:ring-[rgba(10,10,10,0.08)]",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#F7F7F5]",
        className
      )}
      ref={ref}
      {...props}
    />
  );
})
Textarea.displayName = "Textarea"

export { Textarea }