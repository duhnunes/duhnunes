import { ArrowUpRightIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/**
 * The ↗ after a link that leaves the site, sized to the text around it. Screen
 * readers hear "opens in a new tab" instead, since every external link does.
 */
export function ExternalArrow({ className }: { className?: string }) {
  return (
    <>
      <ArrowUpRightIcon
        aria-hidden="true"
        className={cn("ml-0.5 inline-block size-[1em] -translate-y-px align-middle", className)}
      />
      <span className="sr-only"> (opens in a new tab)</span>
    </>
  )
}
