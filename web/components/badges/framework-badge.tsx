import { Badge, spin } from "@/components/badges/badge"

/**
 * A framework: a star, with two planets going around it at their own speeds.
 * `phase` (0..1) starts them elsewhere, so two of these on a page don't move as one.
 */
export function FrameworkBadge({ phase = 0 }: { phase?: number }) {
  return (
    <Badge label="framework">
      <g className="fill-none stroke-zinc-700">
        <circle r="6.5" />
        <circle r="12" />
      </g>
      <path d="M0 -4.5 L1.2 -1.2 L4.5 0 L1.2 1.2 L0 4.5 L-1.2 1.2 L-4.5 0 L-1.2 -1.2 Z" className="fill-zinc-50" />
      <g className="badge-turn" style={spin(5, phase)}>
        <circle cx="6.5" r="1.4" className="fill-zinc-300" />
      </g>
      <g className="badge-turn" style={spin(11, phase + 0.4)}>
        <circle cx="12" r="1.8" className="fill-zinc-400" />
      </g>
    </Badge>
  )
}
