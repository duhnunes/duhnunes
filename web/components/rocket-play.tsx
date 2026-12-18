"use client"

import { useEffect, useRef, useState } from "react"

import { SHIP_PATH } from "@/lib/rocket-flight"

/** The ship's length on the banner, in px. */
export const SHIP_SIZE = 26
/** The round port's radius, in px (size-16); the video's dark sky opens out of it. */
export const PORT_RADIUS = 32

/**
 * The play button of a plugin's banner: a small ship in a round port of dark sky,
 * pointing right like a play mark. Under the pointer it holds still and its engine
 * puffs a steady trail of smoke behind it, kept inside the port. Clicked, it takes off
 * (lib/rocket-flight.ts flies it over the screen to reveal the video) and comes back
 * when the video closes, gliding in from the left and braking to a stop.
 */
export function RocketPlay({
  label,
  playing,
  onPlay,
}: {
  label: string
  /** While the video is out, so is the ship. */
  playing: boolean
  onPlay: (button: HTMLButtonElement, ship: { x: number; y: number; size: number }) => void
}) {
  const shipRef = useRef<SVGSVGElement>(null)
  const wasPlaying = useRef(playing)
  const [returning, setReturning] = useState(false)

  // Coming back after the video: glide in from the left, then hold still.
  useEffect(() => {
    if (wasPlaying.current && !playing) {
      shipRef.current?.animate(
        [
          { transform: "translateX(-220px)", opacity: 0 },
          { transform: "translateX(-140px)", opacity: 1, offset: 0.25 },
          { transform: "translateX(0)", opacity: 1 },
        ],
        { duration: 1100, easing: "cubic-bezier(0.1, 0.7, 0.2, 1)" },
      )
      queueMicrotask(() => setReturning(true))
      window.setTimeout(() => setReturning(false), 1300)
    }
    wasPlaying.current = playing
  }, [playing])

  return (
    <button
      type="button"
      aria-label={label}
      onClick={(event) => {
        const rect = shipRef.current!.getBoundingClientRect()
        onPlay(event.currentTarget, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, size: SHIP_SIZE })
      }}
      data-engine={returning ? "on" : undefined}
      className="group/play absolute inset-0 grid cursor-pointer place-items-center focus-visible:outline-none"
    >
      {/* The port: a disc of dark sky that also keeps the smoke from spilling out. */}
      <span
        aria-hidden="true"
        className="relative size-16 overflow-hidden rounded-full border border-zinc-700/80 bg-zinc-950/70 shadow-lg shadow-black/40 backdrop-blur-sm transition-colors group-hover/play:border-zinc-500 group-focus-visible/play:ring-2 group-focus-visible/play:ring-zinc-400 group-focus-visible/play:ring-offset-2 group-focus-visible/play:ring-offset-zinc-950"
      >
        {/* Exhaust: a steady stream of puffs from the ship's tail, drifting back. */}
        <span className="absolute top-1/2 left-[40%] h-0 w-0">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span
              key={i}
              className="rocket-puff absolute size-2.5 rounded-full bg-zinc-300 opacity-0"
              style={{ animationDelay: `${i * 150}ms` }}
            />
          ))}
        </span>
      </span>
      {/* The ship sits over the port, not inside it, so it can glide in across the banner. */}
      <svg
        ref={shipRef}
        aria-hidden="true"
        viewBox="-12 -10 26 20"
        style={{ width: (SHIP_SIZE * 26) / 24 }}
        className={playing ? "invisible absolute" : "absolute translate-x-0.5"}
      >
        <path d={SHIP_PATH} className="fill-zinc-50" />
      </svg>
    </button>
  )
}
