// The jump between pages: the visitor flies sideways at high speed, the stars
// stretch into streaks, and the next page arrives from the side it flew towards.
//
// One starfield does both halves. Leaving, it speeds up (easing in) while the page
// slides away; arriving, the same stars are handed to the next page, where they slow
// down (easing out) while the new page slides in. On /orbit the starfield stays on as
// the page's background, drifting slowly; elsewhere it's a temporary overlay.

export type Star = { x: number; y: number; z: number }
/** +1 flies right (the next page comes from the right), -1 flies left. */
export type Direction = 1 | -1

/** In screen widths per second, for the nearest stars. */
export const DRIFT = 0.006
const TOP_SPEED = 6
const LEAVE_MS = 650
const ARRIVE_MS = 1000
// How far the page travels while it leaves or arrives, in screen widths: all the
// way off screen, so the page itself is seen flying past (no fading out).
const SLIDE = 1.05
const STARS = 260
const HANDOFF_TTL_MS = 4000

const easeIn = (t: number) => t * t * t
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

export type Starfield = {
  /** Signed speed: negative moves the stars left (flying right). */
  setSpeed: (speed: number) => void
  setOpacity: (opacity: number) => void
  stars: () => Star[]
  destroy: () => void
}

export function createStarfield(
  canvas: HTMLCanvasElement,
  options: { stars?: Star[]; speed?: number } = {},
): Starfield {
  const ctx = canvas.getContext("2d")!
  const stars: Star[] =
    options.stars ??
    Array.from({ length: STARS }, () => ({
      x: Math.random(),
      y: Math.random(),
      // Most stars are far away (slow, faint); a few are close.
      z: 0.15 + Math.pow(Math.random(), 2) * 0.85,
    }))
  let speed = options.speed ?? 0
  let opacity = 1
  let width = 0
  let height = 0
  let last = performance.now()
  let frame = 0

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    width = canvas.clientWidth
    height = canvas.clientHeight
    canvas.width = Math.round(width * dpr)
    canvas.height = Math.round(height * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  const draw = () => {
    ctx.clearRect(0, 0, width, height)
    if (opacity <= 0) return
    ctx.lineCap = "round"
    for (const star of stars) {
      const x = star.x * width
      const y = star.y * height
      // The streak trails behind the star, longer the faster and closer it is.
      const length = Math.abs(speed) * star.z * width * 0.05
      const alpha = (0.15 + star.z * 0.6) * opacity
      if (length < 1.5) {
        ctx.fillStyle = `rgba(244,244,245,${alpha})`
        ctx.fillRect(x, y, star.z > 0.85 ? 1.5 : 1, star.z > 0.85 ? 1.5 : 1)
        continue
      }
      ctx.strokeStyle = `rgba(244,244,245,${alpha})`
      ctx.lineWidth = 0.4 + star.z
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - Math.sign(speed) * length, y)
      ctx.stroke()
    }
  }

  const step = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    for (const star of stars) {
      star.x += speed * star.z * dt
      // A star that leaves one side comes back on the other, at a new height.
      if (star.x < -0.35 || star.x > 1.35) {
        star.x = speed < 0 ? 1.3 : -0.3
        star.y = Math.random()
      }
    }
    draw()
    frame = requestAnimationFrame(step)
  }

  resize()
  draw()
  frame = requestAnimationFrame(step)
  window.addEventListener("resize", resize)

  return {
    setSpeed: (value) => (speed = value),
    setOpacity: (value) => (opacity = value),
    stars: () => stars,
    destroy: () => {
      cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
    },
  }
}

// The page's own starfield (on /orbit), if it has one: leaving speeds it up
// instead of laying a new one over the page.
let ambient: Starfield | null = null
export function setAmbient(starfield: Starfield | null) {
  ambient = starfield
}

type Handoff = {
  stars: Star[]
  speed: number
  direction: Direction
  hash: string
  at: number
  /** Without motion: the next page only takes its scroll position. */
  still?: boolean
}
let handoff: Handoff | null = null

/** What the page being left handed over; null on any ordinary visit. */
export function takeHandoff() {
  return handoff && performance.now() - handoff.at < HANDOFF_TTL_MS ? handoff : null
}

/** The parts of the page that fly away and arrive (the nav stays, like a cockpit). */
const content = () => [...document.querySelectorAll<HTMLElement>("[data-warp]")]
/**
 * Scenes drawn on a canvas that covers the screen (the black hole) don't fly off as
 * elements: they shift what they draw, so nothing is cut at the canvas's edge.
 */
const shifters = new Set<(px: number, redraw?: boolean) => void>()
let currentShift = 0
function shiftAll(px: number) {
  currentShift = px
  for (const shifter of shifters) shifter(px)
}
/** Registers a scene to shift with the page; it's placed where the warp is right now. */
export function onWarpShift(shifter: (px: number, redraw?: boolean) => void) {
  shifters.add(shifter)
  shifter(currentShift, true)
  return () => {
    shifters.delete(shifter)
  }
}

/** The home page's grey sky: it stays in place and only fades, to black and back. */
const sky = () => document.querySelector<HTMLElement>("[data-warp-sky]")

function animate(ms: number, frame: (t: number) => void) {
  let id = 0
  let cancelled = false
  const done = new Promise<void>((resolve) => {
    const start = performance.now()
    const step = (now: number) => {
      if (cancelled) return
      const t = Math.min(1, (now - start) / ms)
      frame(t)
      if (t < 1) id = requestAnimationFrame(step)
      else resolve()
    }
    id = requestAnimationFrame(step)
  })
  return {
    done,
    cancel: () => {
      cancelled = true
      cancelAnimationFrame(id)
    },
  }
}

/** A starfield over the page and under the nav, for pages without one of their own. */
function overlay(options: { stars?: Star[]; speed?: number }) {
  const root = document.createElement("div")
  root.setAttribute("aria-hidden", "true")
  root.style.cssText = "position:fixed;inset:0;z-index:15;pointer-events:none"
  const canvas = document.createElement("canvas")
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%"
  root.append(canvas)
  document.body.append(root)
  const starfield = createStarfield(canvas, options)
  return {
    starfield,
    remove: () => {
      starfield.destroy()
      root.remove()
    },
  }
}

let leaving = false
// The overlay of the page being left keeps the stars streaming until the next page
// takes over, however long it takes to load (up to a safety limit).
let departing: { remove: () => void } | null = null
const LOAD_LIMIT_MS = 10_000
let trips = 0
function landed() {
  departing?.remove()
  departing = null
  currentShift = 0
  leaving = false
}

/**
 * Flies off the page, then calls `navigate` at top speed. `hash` is where the next
 * page should land ("" for its top). Without motion, it just navigates.
 */
export async function leave(direction: Direction, hash: string, navigate: () => void) {
  if (leaving) return
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    handoff = { stars: [], speed: 0, direction, hash, at: performance.now(), still: true }
    return navigate()
  }
  leaving = true
  const parts = content()
  const backdrop = sky()
  const sheet = ambient ? null : overlay({ speed: 0 })
  const starfield = ambient ?? sheet!.starfield
  // Stars fade in as the speed builds, so the page doesn't flash a starfield at rest.
  if (sheet) starfield.setOpacity(0)

  await animate(LEAVE_MS, (t) => {
    const e = easeIn(t)
    starfield.setSpeed(-direction * (DRIFT + (TOP_SPEED - DRIFT) * e))
    if (sheet) starfield.setOpacity(Math.min(1, t * 2))
    if (backdrop) backdrop.style.opacity = String(1 - t)
    // The page flies past as a whole.
    for (const part of parts) part.style.transform = `translateX(${-direction * e * SLIDE * 100}vw)`
    shiftAll(-direction * e * SLIDE * window.innerWidth)
  }).done

  handoff = {
    // A copy: the old starfield keeps running until its page unmounts.
    stars: starfield.stars().map((star) => ({ ...star })),
    speed: -direction * TOP_SPEED,
    direction,
    hash,
    at: performance.now(),
  }
  departing = sheet
  const trip = ++trips
  navigate()
  // Only this trip's limit: a later trip has its own.
  window.setTimeout(() => trip === trips && leaving && landed(), LOAD_LIMIT_MS)
}

/**
 * Called by the page being arrived at, before its first paint. `own` is the page's
 * own starfield (on /orbit); without one, a temporary overlay carries the stars.
 * Returns a cancel for unmounting; the handoff is kept until an arrival finishes,
 * so a remount (React runs effects twice in development) starts it over.
 */
export function arrive(own: Starfield | null) {
  const from = takeHandoff()
  if (!from) return () => {}
  landed()
  // The page's own scroll: its top, or the section the visitor asked for.
  const target = from.hash ? document.querySelector(from.hash) : null
  window.scrollTo({
    top: target ? window.scrollY + target.getBoundingClientRect().top : 0,
    behavior: "instant",
  })
  if (from.still) {
    handoff = null
    return () => {}
  }
  const parts = content()
  for (const part of parts) {
    part.style.transform = `translateX(${from.direction * SLIDE * 100}vw)`
  }
  shiftAll(from.direction * SLIDE * window.innerWidth)
  const backdrop = sky()
  if (backdrop) backdrop.style.opacity = "0"
  const sheet = own ? null : overlay({ stars: from.stars, speed: from.speed })
  const starfield = own ?? sheet!.starfield

  const rest = own ? -from.direction * DRIFT : 0
  const run = animate(ARRIVE_MS, (t) => {
    const e = easeOut(t)
    starfield.setSpeed(from.speed + (rest - from.speed) * e)
    if (sheet) starfield.setOpacity(1 - e)
    if (backdrop) backdrop.style.opacity = t < 1 ? String(e) : ""
    // The page comes in from the side, its own background first, and settles.
    for (const part of parts) {
      part.style.transform = t < 1 ? `translateX(${from.direction * (1 - e) * SLIDE * 100}vw)` : ""
    }
    shiftAll(t < 1 ? from.direction * (1 - e) * SLIDE * window.innerWidth : 0)
  })
  void run.done.then(() => {
    if (handoff === from) handoff = null
    sheet?.remove()
  })
  return () => {
    run.cancel()
    sheet?.remove()
  }
}
