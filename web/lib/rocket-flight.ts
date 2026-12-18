// The rocket's flight that opens a plugin's video, drawn on a canvas over the whole
// screen. It lifts off the banner pitching its nose up, climbs, rolls over to the
// left, dives down the left side and pulls out level at mid-screen, then burns hard
// across to the right and out of sight. That last pass leaves a cone of smoke, thick
// enough to hide the video's frame; the smoke thins out oldest-first, from left to
// right, and the video is there behind it.
//
// The path is a chain of Hermite curves joined with matching tangents, and the ship
// always points along its velocity, so it never turns on the spot or skids sideways.

type Point = { x: number; y: number }
type Waypoint = Point & { tx: number; ty: number }
type Puff = {
  x: number
  y: number
  vx: number
  vy: number
  born: number
  life: number
  r0: number
  r1: number
  a: number
  heavy: boolean
}

/** The ship's outline, pointing along +x, about 24 units long (also drawn in RocketPlay). */
export const SHIP_PATH = "M 12 0 L -9 -8 L -5 0 L -9 8 Z"

const MANEUVER_MS = 1350
/** How long the smoke takes to clear away, once the ship is gone. */
const CLEAR_MS = 1300
/** The ship's length once it has come close, at the pass, in px. */
const CLOSE_SIZE = 84
// The speed never drops: it lifts off from rest, is flying faster than its average by
// the end of the maneuver (k, the speed there over the maneuver's average), and keeps
// accelerating through the pass from that same speed.
const K = 1.7
const liftoff = (u: number) => (3 - K) * u * u + (K - 2) * u * u * u

/** A soft round puff, drawn once and stamped (much cheaper than a gradient per puff). */
function puffSprite() {
  const size = 128
  const sprite = document.createElement("canvas")
  sprite.width = sprite.height = size
  const g = sprite.getContext("2d")!
  const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  // A cold grey, not white: smoke lit by distant starlight.
  gradient.addColorStop(0, "rgba(170,170,178,1)")
  gradient.addColorStop(0.45, "rgba(170,170,178,0.5)")
  gradient.addColorStop(1, "rgba(170,170,178,0)")
  g.fillStyle = gradient
  g.fillRect(0, 0, size, size)
  return sprite
}

function hermite(a: Waypoint, b: Waypoint, steps: number) {
  const scale = Math.hypot(b.x - a.x, b.y - a.y)
  const points: Point[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const t2 = t * t
    const t3 = t2 * t
    const h00 = 2 * t3 - 3 * t2 + 1
    const h10 = t3 - 2 * t2 + t
    const h01 = -2 * t3 + 3 * t2
    const h11 = t3 - t2
    points.push({
      x: h00 * a.x + h10 * a.tx * scale + h01 * b.x + h11 * b.tx * scale,
      y: h00 * a.y + h10 * a.ty * scale + h01 * b.y + h11 * b.ty * scale,
    })
  }
  return points
}

/** A polyline with its running length, to move along it at a given distance. */
function track(waypoints: Waypoint[]) {
  const points: Point[] = []
  waypoints.slice(1).forEach((b, i) => {
    const segment = hermite(waypoints[i], b, 60)
    points.push(...(i === 0 ? segment : segment.slice(1)))
  })
  const lengths = [0]
  for (let i = 1; i < points.length; i++)
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y))
  const total = lengths[lengths.length - 1]
  /** Position and heading at a fraction (0..1) of the way along. */
  const at = (f: number) => {
    const d = Math.max(0, Math.min(1, f)) * total
    let i = 1
    while (i < lengths.length - 1 && lengths[i] < d) i++
    const a = points[i - 1]
    const b = points[i]
    const t = (d - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1)
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, heading: Math.atan2(b.y - a.y, b.x - a.x) }
  }
  return { at, total }
}

export function flyRocket(
  canvas: HTMLCanvasElement,
  {
    from,
    size,
    frame,
    onPass,
    onClearing,
    onClear,
  }: {
    /** Where the ship sits on the banner (its middle), pointing right. */
    from: Point
    /** Its length there, in px; it grows as it comes closer. */
    size: number
    /** The video's frame on screen, which the smoke has to hide. */
    frame: DOMRect
    /** Each frame of the last pass: how far right the ship has got. */
    onPass: (x: number) => void
    /**
     * Each frame once the ship is gone: the smoke is cleared away left of `gone`, still
     * all there right of `left`, and thins out evenly in between.
     */
    onClearing: (gone: number, left: number) => void
    /** The last of the smoke is gone. */
    onClear: () => void
  },
) {
  const ctx = canvas.getContext("2d")!
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const W = window.innerWidth
  const H = window.innerHeight
  canvas.width = Math.round(W * dpr)
  canvas.height = Math.round(H * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const sprite = puffSprite()
  // Built here, not at import: the server has no Path2D.
  const SHIP = new Path2D(SHIP_PATH)
  const passY = frame.top + frame.height / 2

  // Lift off nose-up, climb, roll over to the left, dive, and pull out level.
  const apexY = Math.max(H * 0.07, from.y - H * 0.4)
  const maneuver = track([
    { x: from.x, y: from.y, tx: 1, ty: 0 },
    { x: from.x + W * 0.03, y: from.y - H * 0.13, tx: 0, ty: -1 },
    { x: from.x - W * 0.14, y: apexY, tx: -1, ty: 0 },
    { x: W * 0.07, y: passY - H * 0.12, tx: 0, ty: 1 },
    { x: W * 0.15, y: passY, tx: 1, ty: 0 },
  ])
  const pass = track([
    { x: W * 0.15, y: passY, tx: 1, ty: 0 },
    { x: W + CLOSE_SIZE * 2, y: passY, tx: 1, ty: 0 },
  ])
  // The speed it comes out of the dive with (px/ms), carried into the pass; the pass
  // takes long enough that it is still speeding up (s: its starting speed over its average).
  const v1 = (maneuver.total * K) / MANEUVER_MS
  const PASS_MS = Math.min(900, Math.max(380, (0.55 * pass.total) / v1))
  const s0 = Math.min(0.95, (v1 * PASS_MS) / pass.total)
  const grow = CLOSE_SIZE / size - 1

  const puffs: Puff[] = []
  const start = performance.now()
  let last = start
  let frameId = 0
  let revealed = 0
  let ship = { x: from.x, y: from.y, heading: 0, scale: 1 }

  const emit = (now: number, heavy: boolean, dt: number) => {
    // px per unit of SHIP_PATH, right now; the tail is 9 units behind the middle.
    const unit = (size / 24) * ship.scale
    const back = { x: ship.x - Math.cos(ship.heading) * 9 * unit, y: ship.y - Math.sin(ship.heading) * 9 * unit }
    const count = Math.round((heavy ? 5 : 2.5) * dt)
    for (let i = 0; i < count; i++) {
      const spread = (Math.random() - 0.5) * 0.6
      puffs.push({
        // Spread along the ground covered since the last frame, so the trail is unbroken.
        x: back.x - Math.cos(ship.heading) * Math.random() * (heavy ? 26 : 6),
        y: back.y - Math.sin(ship.heading) * Math.random() * (heavy ? 26 : 6),
        vx: -Math.cos(ship.heading + spread) * 0.02,
        vy: -Math.sin(ship.heading + spread) * 0.02 + (Math.random() - 0.5) * 0.03,
        born: now,
        // The pass's smoke billows out to hide the whole frame and hangs there, thinning
        // slowly, until the clearing front (below) takes it away.
        life: heavy ? 2600 : 650 + Math.random() * 250,
        r0: (heavy ? 3 : 1.6) * unit,
        r1: heavy ? frame.height * (0.45 + Math.random() * 0.25) : 18 + Math.random() * 14,
        a: heavy ? 0.26 : 0.3,
        heavy,
      })
    }
  }

  const tick = (now: number) => {
    const dt = Math.min(3, (now - last) / 16.67)
    last = now
    const t = now - start
    if (t < MANEUVER_MS) {
      const u = t / MANEUVER_MS
      ship = { ...maneuver.at(liftoff(u)), scale: 1 + grow * u * u }
      emit(now, false, dt)
    } else if (t < MANEUVER_MS + PASS_MS) {
      const p = (t - MANEUVER_MS) / PASS_MS
      // Burning hard: it keeps speeding up all the way out.
      ship = { ...pass.at(s0 * p + (1 - s0) * p * p), scale: 1 + grow }
      emit(now, true, dt)
      onPass(ship.x)
    } else if (!revealed) {
      revealed = now
    }

    ctx.clearRect(0, 0, W, H)
    for (const puff of puffs) {
      const age = (now - puff.born) / puff.life
      if (age >= 1) continue
      puff.x += puff.vx * dt * 16.67
      puff.y += puff.vy * dt * 16.67
      // The pass's smoke billows out at once, so the frame is never seen bare behind the ship.
      const r = puff.r0 + (puff.r1 - puff.r0) * (1 - Math.pow(1 - age, puff.heavy ? 7 : 3))
      ctx.globalAlpha = puff.a * Math.pow(1 - age, puff.heavy ? 0.8 : 1.4)
      ctx.drawImage(sprite, puff.x - r, puff.y - r, r * 2, r * 2)
    }
    ctx.globalAlpha = 1

    // Once the ship is gone the smoke clears away from left to right, the way it was
    // laid: a soft front sweeps across, erasing it, and the video shows where it has gone.
    if (revealed) {
      const c = Math.min(1, (now - revealed) / CLEAR_MS)
      const eased = c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2
      const soft = W * 0.3
      const front = frame.left - 40 + (W + soft + 40 - frame.left) * eased
      const edge = ctx.createLinearGradient(front - soft, 0, front, 0)
      edge.addColorStop(0, "rgba(0,0,0,1)")
      edge.addColorStop(1, "rgba(0,0,0,0)")
      ctx.globalCompositeOperation = "destination-out"
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, front, H)
      ctx.globalCompositeOperation = "source-over"
      onClearing(front - soft, front)
      if (c >= 1) {
        onClear()
        return
      }
    }

    if (!revealed) {
      ctx.save()
      ctx.translate(ship.x, ship.y)
      ctx.rotate(ship.heading)
      ctx.scale((size / 24) * ship.scale, (size / 24) * ship.scale)
      ctx.fillStyle = "#fafafa"
      ctx.fill(SHIP)
      ctx.restore()
    }

    frameId = requestAnimationFrame(tick)
  }
  frameId = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frameId)
}
