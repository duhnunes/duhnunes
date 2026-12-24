import { Badge, spin } from "@/components/badges/badge"

// The orbit, seen from a low angle (globals.css moves the moon over the same ellipse).
const RING_NEAR = "M-14 0 A14 4.5 0 0 0 14 0"
const RING_FAR = "M-14 0 A14 4.5 0 0 1 14 0"

/** The moon on its orbit. */
function Moon() {
  return (
    <g className="badge-orbit-x">
      <circle r="2" className="badge-orbit-y fill-zinc-50" />
    </g>
  )
}

/**
 * A plugin: a planet, part of some star's system, with a moon running along its ring.
 * The moon passes in front of it and behind it: it is drawn under the planet, and
 * again over it for the near half of its orbit.
 */
export function PluginBadge() {
  return (
    <Badge label="plugin">
      <g transform="rotate(-18)" style={spin(5)}>
        <path d={RING_FAR} className="fill-none stroke-zinc-500" />
        <Moon />
        <circle r="5.5" className="fill-zinc-400" />
        <path d={RING_NEAR} className="fill-none stroke-zinc-500" />
        <g className="badge-near">
          <Moon />
        </g>
      </g>
    </Badge>
  )
}
