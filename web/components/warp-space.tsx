"use client"

import { useLayoutEffect, useRef } from "react"

import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { arrive, createStarfield, DRIFT, setAmbient, takeHandoff } from "@/lib/warp"

/**
 * Lands the visitor on this page when they arrive through a warp (see lib/warp.ts).
 * With `ambient`, the page keeps a starfield behind it, drifting slowly to the left:
 * the warp's own stars, slowed down.
 */
export function WarpSpace({ ambient = false }: { ambient?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const reducedMotion = useReducedMotion()

  // Layout effect: the new page must be placed off screen before its first paint.
  useLayoutEffect(() => {
    if (!ambient) return arrive(null)
    const canvas = canvasRef.current
    if (!canvas || reducedMotion === null) return
    const from = takeHandoff()
    const starfield = createStarfield(canvas, {
      stars: from?.still ? undefined : from?.stars,
      speed: reducedMotion ? 0 : from && !from.still ? from.speed : -DRIFT,
    })
    setAmbient(starfield)
    const cancel = arrive(starfield)
    return () => {
      cancel()
      setAmbient(null)
      starfield.destroy()
    }
  }, [ambient, reducedMotion])

  if (!ambient) return null
  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 size-full"
    />
  )
}
