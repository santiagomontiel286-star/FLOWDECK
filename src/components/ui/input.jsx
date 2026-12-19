import * as React from "react"
import { cn } from "@/lib/utils"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-9 w-full rounded-lg border border-[#E0E0DD] bg-white px-3 py-2 text-sm text-[#0A0A0A] placeholder:text-[#ABABAB] shadow-sm transition-all duration-150",
        "focus:outline-none focus:border-[#0A0A0A] focus:ring-2 focus:ring-[rgba(10,10,10,0.08)]",
        "disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-[#F7F7F5]",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className
      )}
      ref={ref}
      {...props}
    />
  );
})
Input.displayName = "Input"

export { Input }