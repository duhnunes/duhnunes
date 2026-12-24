import { Badge, spin } from "@/components/badges/badge"

/** An extension: a satellite sweeping back and forth over the edge of a bigger world. */
export function ExtensionBadge() {
  return (
    <Badge label="extension">
      <path d="M-14 11 A20 20 0 0 1 14 11" className="fill-none stroke-zinc-500" />
      {/* It swings about the world's middle, so it keeps its height and faces down. */}
      <g transform="translate(0 25.3)">
        <g className="badge-sweep" style={spin(14, 0.1)}>
          <g transform="translate(0 -29)">
            <path d="M-3 0 H3" className="stroke-zinc-400" />
            <rect x="-1.8" y="-1.8" width="3.6" height="3.6" className="fill-zinc-50" />
            <rect x="-7" y="-1.3" width="4" height="2.6" className="fill-zinc-400" />
            <rect x="3" y="-1.3" width="4" height="2.6" className="fill-zinc-400" />
          </g>
        </g>
      </g>
    </Badge>
  )
}
