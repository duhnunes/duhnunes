"use client"

import { useLayoutEffect, useRef } from "react"

import { heroTools, site } from "@/content/site"
import { useReducedMotion } from "@/hooks/use-reduced-motion"
import { createBlackHole, HOME_FALL_START, type FrameState } from "@/lib/black-hole"
import { ExternalArrow } from "@/components/external-arrow"
import { takeSky } from "@/lib/surfacing"
import { onWarpShift } from "@/lib/warp"

// The fall finishes before the section ends, leaving a stretch of pure black
// (the limbo) before the tools scroll in.
const FALL_END = 0.77
// The hole starts already 16% into the fall: bigger, and a shorter scroll to the
// limbo. The section is shortened by the same stretch, so the fall keeps its pace.

export function FallHero() {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)
  const reducedMotion = useReducedMotion()

  // Layout effect: the hole must be drawn before the first paint, so arriving
  // from the 404 hands over without an empty frame.
  useLayoutEffect(() => {
    const section = sectionRef.current
    const canvas = canvasRef.current
    const hero = heroRef.current
    if (!section || !canvas || !hero || reducedMotion === null) return

    // The hero text is pulled towards the horizon as the visitor falls.
    const onFrame = ({ cx, cy, fall }: FrameState) => {
      const e = fall < 0.5 ? 2 * fall * fall : 1 - Math.pow(-2 * fall + 2, 2) / 2
      // Layout box (offset*), not the transformed one, so the pull doesn't feed back.
      const dx = (cx - hero.offsetLeft - hero.offsetWidth / 2) * e * 0.5
      const dy = (cy - hero.offsetTop - hero.offsetHeight) * e * 0.5
      hero.style.opacity = String(Math.max(0, 1 - fall * 1.4))
      hero.style.transform = `translate(${dx}px, ${dy}px) scale(${1 - e * 0.7}) rotate(${e * 25}deg)`
      hero.style.visibility = fall >= 0.72 ? "hidden" : "visible"
    }
    const blackHole = createBlackHole(canvas, {
      reducedMotion,
      onFrame,
      start: HOME_FALL_START,
      // Arriving from the 404: keep its streaks and stars, so the lights don't reshuffle.
      sky: takeSky(),
    })

    // In a warp, the hole flies sideways with the page, drawn shifted on its canvas.
    const stopShift = onWarpShift((px, redraw) => blackHole.setShift(px, redraw))

    // The grey sky behind the hole (app/page.tsx) is only on while the hole can be
    // seen. Once the fall is over it's all black, and leaving the limbo in a warp
    // must not uncover a grey sky behind it.
    const sky = document.querySelector<HTMLElement>("[data-warp-sky]")
    const update = () => {
      if (reducedMotion) return
      const rect = section.getBoundingClientRect()
      const total = rect.height - window.innerHeight
      const progress = total > 0 ? Math.max(0, Math.min(1, -rect.top / total)) : 0
      const fall = Math.min(1, progress / FALL_END)
      blackHole.setFall(fall)
      if (sky) sky.style.visibility = fall >= 1 ? "hidden" : ""
    }
    update()
    window.addEventListener("scroll", update, { passive: true })
    window.addEventListener("resize", update)

    // Stop animating while the section is off screen.
    const visibility = new IntersectionObserver(([entry]) =>
      blackHole.setActive(entry.isIntersecting),
    )
    visibility.observe(section)

    return () => {
      window.removeEventListener("scroll", update)
      window.removeEventListener("resize", update)
      visibility.disconnect()
      stopShift()
      if (sky) sky.style.visibility = ""
      blackHole.destroy()
    }
  }, [reducedMotion])

  return (
    <section
      ref={sectionRef}
      aria-label="Intro"
      className={reducedMotion ? "relative h-svh" : "relative h-[240svh]"}
    >
      {/* No background of its own: the sky's grey is a fixed layer on the page (see app/page.tsx). */}
      <div className="sticky top-0 h-svh overflow-hidden">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
        <div
          ref={heroRef}
          className="absolute bottom-10 left-6 origin-bottom-left sm:bottom-14 sm:left-12"
        >
          <div data-warp className="surface-in">
            <h1 className="text-4xl font-medium tracking-tight text-zinc-50 sm:text-5xl">
              {site.name}
            </h1>
            <p className="mt-2 text-base text-zinc-400">{site.tagline}</p>
            <ul className="mt-4 flex gap-3 font-mono text-sm text-zinc-500">
              {heroTools.map((tool, i) => (
                <li key={tool.name} className="flex gap-3">
                  {i > 0 && <span aria-hidden="true">·</span>}
                  <a
                    href={tool.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition-colors hover:text-zinc-200"
                  >
                    {tool.name.toLowerCase().replace(/ /g, "-")}
                    <ExternalArrow />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
