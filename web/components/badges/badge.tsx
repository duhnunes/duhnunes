import type { CSSProperties, ReactNode } from "react"

/** A length of time in seconds, started `phase` (0..1) of the way through. */
export const spin = (seconds: number, phase = 0) =>
  ({ "--period": `${seconds}s`, "--phase": phase }) as CSSProperties

/**
 * What every badge shares: a small drawing of something in space, then the word that
 * says what the project is. The word does the explaining; the drawing is decoration.
 * The drawing's (0, 0) is its middle, in a 34 x 26 box. Its movement is in globals.css.
 */
export function Badge({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 font-mono text-xs text-zinc-300">
      <svg aria-hidden="true" viewBox="0 0 34 26" className="h-[26px] w-[34px] overflow-visible">
        <g transform="translate(17 13)">{children}</g>
      </svg>
      {label}
    </span>
  )
}
