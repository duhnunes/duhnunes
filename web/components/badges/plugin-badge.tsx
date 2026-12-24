import { Badge, spin } from "@/components/badges/badge"

/** Each plugin has a planet of its own. */
const PLANETS = {
  /** One moon running along a ring. */
  ringed: { radius: 5.5, ring: "stroke-zinc-500", moons: [{ r: 2, phase: 0 }], seconds: 5 },
  /** A convoy of small moons, one behind the other. */
  fleet: {
    radius: 4.5,
    ring: "stroke-zinc-800",
    moons: [
      { r: 1.6, phase: 0.24 },
      { r: 1.3, phase: 0.12 },
      { r: 1.3, phase: 0 },
    ],
    seconds: 8,
  },
}

export type Planet = keyof typeof PLANETS

// The orbit, seen from a low angle (globals.css moves the moons over the same ellipse).
const RING = "M-14 0 A14 4.5 0 0 0 14 0"
const RING_BEHIND = "M-14 0 A14 4.5 0 0 1 14 0"

/**
 * A plugin: a planet, part of some star's system, with its moons. They pass in front
 * of it and behind it: each moon is drawn under the planet, and again over it for the
 * near half of its orbit.
 */
export function PluginBadge({ planet }: { planet: Planet }) {
  const { radius, ring, moons, seconds } = PLANETS[planet]
  const convoy = (near: boolean) =>
    moons.map(({ r, phase }) => (
      <g key={phase} className={near ? "badge-near" : undefined} style={spin(seconds, phase)}>
        <g className="badge-orbit-x">
          <circle r={r} className="badge-orbit-y fill-zinc-50" />
        </g>
      </g>
    ))
  return (
    <Badge label="plugin">
      <g transform="rotate(-18)">
        <path d={RING_BEHIND} className={`fill-none ${ring}`} />
        {convoy(false)}
        <circle r={radius} className="fill-zinc-400" />
        <path d={RING} className={`fill-none ${ring}`} />
        {convoy(true)}
      </g>
    </Badge>
  )
}
