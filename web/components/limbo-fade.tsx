"use client"

import { useEffect, useRef } from "react"

// Black fades at the top and bottom of the window, once the visitor is through
// the hole: the tools rise out of the dark instead of being cut by the window's edge.
// They come in during the pure-black stretch after the fall, so they're never seen arriving.
export function LimboFade() {
  const topRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const top = topRef.current
    const bottom = bottomRef.current
    const tools = document.getElementById("tools")
    if (!top || !bottom || !tools) return

    const clamp = (n: number) => Math.max(0, Math.min(1, n))
    const update = () => {
      const vh = window.innerHeight
      // 0 while the hole is still on screen, 1 once the tools reach the window's bottom.
      const inLimbo = clamp(1 - (tools.getBoundingClientRect().top - vh) / (vh * 0.25))
      // The bottom fade steps aside at the end of the page, so the footer reads clean.
      const left = document.documentElement.scrollHeight - window.scrollY - vh
      const beforeEnd = clamp(left / bottom.offsetHeight)
      top.style.opacity = String(inLimbo)
      bottom.style.opacity = String(inLimbo * beforeEnd)
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)
    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none">
      {/* Under the nav (z-20), over the cards. */}
      <div
        ref={topRef}
        className="fixed inset-x-0 top-0 z-10 h-24 bg-linear-to-b from-black to-transparent opacity-0 sm:h-32"
      />
      <div
        ref={bottomRef}
        className="fixed inset-x-0 bottom-0 z-10 h-24 bg-linear-to-t from-black to-transparent opacity-0 sm:h-32"
      />
    </div>
  )
}
