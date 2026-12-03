import * as React from "react"

import { cn } from "@/lib/utils"

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          "flex min-h-[80px] w-full py-3 rounded-xl border border-hairline/80 bg-paper/50 px-4 text-sm text-ink transition placeholder:text-ink-soft/55 focus-visible:border-brand/40 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blush disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }

