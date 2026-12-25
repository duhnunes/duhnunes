"use client"

import { XIcon } from "lucide-react"
import Image from "next/image"
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"

import {
  cardBodyClass,
  cardClass,
  traceCanvasClass,
  useTracedBorder,
} from "@/components/tool-card"
import { PluginBadge } from "@/components/badges/plugin-badge"
import { ExternalArrow } from "@/components/external-arrow"
import { PORT_RADIUS, RocketPlay } from "@/components/rocket-play"
import { downloadPath, type Plugin } from "@/content/plugins"
import { flyRocket } from "@/lib/rocket-flight"
import { cn } from "@/lib/utils"

const OPEN_MS = 450
const CLOSE_MS = 380
const MAX_WIDTH = 896
const EASE_OUT = "cubic-bezier(0.2, 0.8, 0.2, 1)"
const EASE_IN_OUT = "cubic-bezier(0.6, 0, 0.3, 1)"

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

/** Text with `backtick` parts shown as code. */
function Rich({ text }: { text: string }) {
  return text.split("`").map((part, i) =>
    i % 2 ? (
      <code key={i} className="rounded bg-zinc-900 px-1 py-0.5 font-mono text-[0.85em] text-zinc-200">
        {part}
      </code>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  )
}

function PluginCard({
  plugin,
  index,
  lifted,
  onOpen,
  setElement,
}: {
  plugin: Plugin
  index: number
  /** Open: the card has left its place in the grid. */
  lifted: boolean
  onOpen: (origin: HTMLElement) => void
  setElement: (element: HTMLButtonElement | null) => void
}) {
  const { cardRef, canvasRef, stage } = useTracedBorder<HTMLButtonElement>(index)
  return (
    <button
      ref={(element) => {
        cardRef.current = element
        setElement(element)
      }}
      type="button"
      onClick={(event) => onOpen(event.currentTarget)}
      aria-haspopup="dialog"
      className={cn(cardClass(stage), lifted && "invisible")}
    >
      <canvas ref={canvasRef} aria-hidden="true" className={traceCanvasClass} />
      <span className={cardBodyClass(stage)}>
        <span className="text-xl font-medium text-zinc-50">{plugin.name}</span>
        <span className="mt-3 max-w-prose text-sm leading-relaxed text-zinc-400">
          {plugin.description}
        </span>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-6">
          <span className="font-mono text-xs text-zinc-500 transition-colors group-hover:text-zinc-300">
            {plugin.label}
          </span>
          <PluginBadge />
        </span>
      </span>
    </button>
  )
}

/** Where the open card sits: centered, as wide as fits, as tall as its content (up to 90%). */
function placement(panel: HTMLElement) {
  const width = Math.min(MAX_WIDTH, window.innerWidth - 32)
  const left = (window.innerWidth - width) / 2
  panel.style.width = `${width}px`
  panel.style.left = `${left}px`
  const height = Math.min(panel.scrollHeight, window.innerHeight * 0.9)
  const top = (window.innerHeight - height) / 2
  panel.style.top = `${top}px`
  return { left, top, width, height }
}

const box = (rect: { left: number; top: number; width: number; height: number }) => ({
  left: `${rect.left}px`,
  top: `${rect.top}px`,
  width: `${rect.width}px`,
  height: `${rect.height}px`,
})

/** The YouTube id in a watch link (youtube.com/watch?v=<id>). */
const youtubeId = (href: string) => new URL(href).searchParams.get("v")

/** The play button's round port of dark sky, at a radius, centered where it sits. */
const port = (at: { x: number; y: number }, radius: number) => `circle(${radius}px at ${at.x}px ${at.y}px)`
/** A radius that reaches every corner of the screen from a point. */
const fullSky = (at: { x: number; y: number }) =>
  Math.hypot(Math.max(at.x, window.innerWidth - at.x), Math.max(at.y, window.innerHeight - at.y))

/** The video's place on screen: centered, 16:9, as big as fits (up to 1280 wide). */
function theater() {
  const width = Math.min(1280, window.innerWidth - 32, ((window.innerHeight - 32) * 16) / 9)
  const height = (width * 9) / 16
  return {
    left: (window.innerWidth - width) / 2,
    top: (window.innerHeight - height) / 2,
    width,
    height,
  }
}

/**
 * The card's video, revealed by the rocket (RocketPlay): the ship takes off from the
 * banner and flies over the screen (lib/rocket-flight.ts); its last pass, left to
 * right, leaves a cone of smoke over the video's frame, and as the smoke thins out
 * the video is there. Closing fades it away, and the ship glides back to the banner.
 * YouTube's player loads as the ship makes its pass (from youtube-nocookie.com), so a
 * card stays light and cookie-free until then.
 */
function VideoTheater({
  plugin,
  banner,
  ship,
  onClosed,
}: {
  plugin: Plugin
  /** The play button, which gets the focus back. */
  banner: HTMLElement
  ship: { x: number; y: number; size: number }
  onClosed: () => void
}) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const frameRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const smokeRef = useRef<HTMLCanvasElement>(null)
  const closing = useRef(false)
  const [smoke, setSmoke] = useState(true)
  // The player is mounted once the banner has arrived, and shown once it has loaded.
  // (With reduced motion there's no flight to wait for.) Only mounted after a click,
  // so reading the media query here never runs on the server.
  const [player, setPlayer] = useState<"off" | "loading" | "on">(() => (reduced() ? "loading" : "off"))
  // (On top of the player, the banner's picture holds the frame until it loads.)
  const id = plugin.video && youtubeId(plugin.video.href)

  const close = () => {
    if (closing.current) return
    closing.current = true
    setPlayer("off")
    const frame = frameRef.current
    const backdrop = backdropRef.current
    if (!frame || !backdrop || reduced()) return onClosed()
    // The dark sky shrinks back into the button's port.
    frame.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: 0, transform: "scale(0.96)" }], {
      duration: CLOSE_MS,
      easing: EASE_IN_OUT,
      fill: "forwards",
    })
    backdrop
      .animate([{ clipPath: port(ship, fullSky(ship)) }, { clipPath: port(ship, PORT_RADIUS) }], {
        duration: CLOSE_MS + 220,
        easing: "cubic-bezier(0.5, 0, 0.75, 0)",
        fill: "forwards",
      })
      .finished.then(onClosed, onClosed)
  }

  useLayoutEffect(() => {
    const frame = frameRef.current
    const backdrop = backdropRef.current
    if (!frame || !backdrop) return
    const to = theater()
    Object.assign(frame.style, box(to))
    closeRef.current?.focus({ preventScroll: true })
    if (reduced()) return
    const smokeCanvas = smokeRef.current
    if (!smokeCanvas) return
    // The button's port opens out until its dark sky is the whole screen.
    backdrop.animate([{ clipPath: port(ship, PORT_RADIUS) }, { clipPath: port(ship, fullSky(ship)) }], {
      duration: 800,
      easing: "cubic-bezier(0.55, 0, 0.3, 1)",
    })
    // The frame stays hidden while the ship flies, and fades in only as its smoke clears
    // away: its mask is the smoke's clearing front turned inside out.
    frame.style.opacity = "0"
    return flyRocket(smokeCanvas, {
      from: ship,
      size: ship.size,
      frame: new DOMRect(to.left, to.top, to.width, to.height),
      onPass: (x) => {
        if (x > to.left) setPlayer((p) => (p === "off" && !closing.current ? "loading" : p))
      },
      onClearing: (gone, left) => {
        if (closing.current) return
        frame.style.opacity = ""
        const mask =
          gone >= to.left + to.width
            ? ""
            : `linear-gradient(90deg, #000 ${gone - to.left}px, transparent ${left - to.left}px)`
        frame.style.maskImage = mask
        frame.style.webkitMaskImage = mask
      },
      onClear: () => setSmoke(false),
    })
  }, [banner, ship])

  useEffect(() => {
    // Escape closes the video first, not the card under it (the card listens too).
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.stopImmediatePropagation()
      close()
    }
    const onResize = () => {
      const frame = frameRef.current
      if (frame && !closing.current) Object.assign(frame.style, box(theater()))
    }
    window.addEventListener("keydown", onKey, { capture: true })
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("keydown", onKey, { capture: true })
      window.removeEventListener("resize", onResize)
      banner.focus({ preventScroll: true })
    }
    // close reads refs only; once per open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [banner])

  if (!id) return null
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div
        ref={backdropRef}
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 bg-black/85 backdrop-blur-sm"
      />
      <div
        ref={frameRef}
        role="dialog"
        aria-modal="true"
        aria-label={`${plugin.name} video`}
        className="absolute overflow-hidden rounded-xl border border-zinc-800 bg-black"
      >
        {/* The banner's picture holds the frame until the player has loaded. */}
        {plugin.image && (
          <Image
            src={plugin.image.src}
            alt=""
            fill
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition: plugin.image.position ?? "center" }}
          />
        )}
        {player !== "off" && (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
            title={`${plugin.name}: ${plugin.video?.label}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            onLoad={() => setPlayer("on")}
            className={cn(
              "absolute inset-0 size-full transition-opacity delay-500 duration-500",
              player === "on" ? "opacity-100" : "opacity-0",
            )}
          />
        )}
      </div>
      <button
        ref={closeRef}
        type="button"
        onClick={close}
        aria-label="Close the video"
        className="absolute top-4 right-4 rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:outline-none"
      >
        <XIcon className="size-5" />
      </button>
      {/* The ship and its smoke, over everything until the smoke clears. */}
      {smoke && !reduced() && (
        <canvas ref={smokeRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
      )}
    </div>,
    document.body,
  )
}

/** The card, opened: it grows out of its place in the grid and shrinks back into it. */
function PluginDialog({
  plugin,
  origin,
  onClosed,
}: {
  plugin: Plugin
  origin: HTMLElement
  onClosed: () => void
}) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const fadeTopRef = useRef<HTMLDivElement>(null)
  const fadeBottomRef = useRef<HTMLDivElement>(null)
  // The banner, while its video plays in the middle of the screen.
  const [video, setVideo] = useState<{ button: HTMLElement; ship: { x: number; y: number; size: number } } | null>(null)

  // Like the limbo's, smaller: the text sinks into the dark at the panel's edges
  // instead of being cut by them. Each fade shows only while there's more to scroll
  // that way, so the title and the last line read clean at the ends.
  const updateFades = () => {
    const panel = panelRef.current
    const top = fadeTopRef.current
    const bottom = fadeBottomRef.current
    if (!panel || !top || !bottom) return
    const clamp = (n: number) => Math.max(0, Math.min(1, n))
    const left = panel.scrollHeight - panel.clientHeight - panel.scrollTop
    top.style.opacity = String(clamp(panel.scrollTop / top.offsetHeight))
    bottom.style.opacity = String(clamp(left / bottom.offsetHeight))
  }
  // Also when the panel or its content changes size: as it grows open, on resize.
  useEffect(() => {
    const panel = panelRef.current
    const content = contentRef.current
    if (!panel || !content) return
    const observer = new ResizeObserver(updateFades)
    observer.observe(panel)
    observer.observe(content)
    return () => observer.disconnect()
  }, [])
  const closing = useRef(false)

  const close = () => {
    const panel = panelRef.current
    const content = contentRef.current
    const backdrop = backdropRef.current
    if (closing.current || !panel || !content || !backdrop) return
    closing.current = true
    if (reduced()) return onClosed()
    const from = panel.getBoundingClientRect()
    const to = origin.getBoundingClientRect()
    panel.style.overflowY = "hidden"
    content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" })
    backdrop.animate([{ opacity: 1 }, { opacity: 0 }], { duration: CLOSE_MS, fill: "forwards" })
    panel
      .animate([box(from), box(to)], { duration: CLOSE_MS, easing: EASE_IN_OUT, fill: "forwards" })
      .finished.then(onClosed)
  }

  // Layout effect: placed and starting from the card before the first paint.
  useLayoutEffect(() => {
    const panel = panelRef.current
    const content = contentRef.current
    const backdrop = backdropRef.current
    if (!panel || !content || !backdrop) return
    const to = placement(panel)
    // The content keeps its final width while the box grows, so the text doesn't reflow.
    content.style.width = `${to.width}px`
    closeRef.current?.focus({ preventScroll: true })
    if (reduced()) {
      content.style.width = ""
      return
    }
    const from = origin.getBoundingClientRect()
    panel.style.overflowY = "hidden"
    backdrop.animate([{ opacity: 0 }, { opacity: 1 }], { duration: OPEN_MS })
    content.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 300,
      delay: OPEN_MS * 0.5,
      fill: "backwards",
    })
    const growing = panel.animate([box(from), box(to)], { duration: OPEN_MS, easing: EASE_OUT })
    growing.finished
      .then(() => {
        panel.style.overflowY = ""
        content.style.width = ""
      })
      .catch(() => {})
  }, [origin])

  // While open: the page behind can't scroll or take focus, Escape closes, and the
  // address points at this card (/orbit#sightline), so it can be shared.
  useEffect(() => {
    const root = document.documentElement
    const others = [...document.body.children].filter(
      (child) => !child.contains(backdropRef.current),
    ) as HTMLElement[]
    const wasInert = others.map((element) => element.inert)
    root.style.overflow = "hidden"
    for (const element of others) element.inert = true
    history.replaceState(history.state, "", `#${plugin.slug}`)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close()
    }
    const onResize = () => {
      const panel = panelRef.current
      if (panel && !closing.current) placement(panel)
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("resize", onResize)
      root.style.overflow = ""
      others.forEach((element, i) => (element.inert = wasInert[i]))
      history.replaceState(history.state, "", window.location.pathname)
      origin.focus({ preventScroll: true })
    }
    // close reads refs only; running this once per open is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [origin, plugin.slug])

  return createPortal(
    <div className="fixed inset-0 z-40">
      <div
        ref={backdropRef}
        aria-hidden="true"
        onClick={close}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${plugin.slug}-title`}
        onScroll={updateFades}
        className="absolute max-h-[90svh] overflow-y-auto overscroll-contain rounded-xl border border-zinc-800 bg-zinc-950 [scrollbar-width:none]"
      >
        {/* Pinned to the panel's edges while it scrolls; the negative margins keep
            them from taking room in the layout. */}
        <div
          ref={fadeTopRef}
          aria-hidden="true"
          className="pointer-events-none sticky top-0 z-10 -mb-10 h-10 bg-linear-to-b from-zinc-950 to-transparent opacity-0 sm:-mb-12 sm:h-12"
        />
        <div ref={contentRef} className="p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <h2 id={`${plugin.slug}-title`} className="text-xl font-medium text-zinc-50">
                {plugin.name}
              </h2>
              <PluginBadge />
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="Close"
              className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-900 hover:text-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:outline-none"
            >
              <XIcon className="size-4" />
            </button>
          </div>

          {/* Every plugin's picture fills the same 3:1 banner frame, cropped to fit (never
              stretched), so the cards match whatever size the screenshots are. */}
          {plugin.image && (
            <div className="relative mt-5 aspect-[3/1] overflow-hidden rounded-xl border border-zinc-800">
              <Image
                src={plugin.image.src}
                alt={plugin.image.alt}
                fill
                sizes={`(min-width: ${MAX_WIDTH}px) ${MAX_WIDTH - 64}px, 100vw`}
                loading="eager"
                className="object-cover"
                style={{ objectPosition: plugin.image.position ?? "center" }}
              />
              {plugin.video && (
                <RocketPlay
                  label={`Play ${plugin.name}'s video`}
                  playing={video !== null}
                  onPlay={(button, ship) => setVideo({ button, ship })}
                />
              )}
            </div>
          )}
          {video && (
            <VideoTheater
              plugin={plugin}
              banner={video.button}
              ship={video.ship}
              onClosed={() => setVideo(null)}
            />
          )}
          <div className="mt-6 flex flex-col items-center gap-3">
            <a
              href={downloadPath(plugin)}
              className="rounded-md bg-zinc-50 px-5 py-2.5 text-sm font-medium text-zinc-950 transition-colors hover:bg-zinc-300 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 focus-visible:outline-none"
            >
              {plugin.download.label}
            </a>
            <p className="text-center font-mono text-xs text-zinc-500">{plugin.meta}</p>
          </div>

          <section className="mt-10">
            <h3 className="font-mono text-sm text-zinc-500">How to install</h3>
            <ol className="mt-4 space-y-4">
              {plugin.install.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full border border-zinc-700 font-mono text-xs text-zinc-400">
                    {i + 1}
                  </span>
                  <div className="text-sm leading-relaxed">
                    <p className="font-medium text-zinc-100">{step.title}</p>
                    <p className="mt-1 text-zinc-400">
                      <Rich text={step.text} />
                      {step.link && (
                        <>
                          {" "}
                          <a
                            href={step.link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-zinc-200 underline decoration-zinc-600 underline-offset-4 transition-colors hover:decoration-zinc-300"
                          >
                            {step.link.label}
                            <ExternalArrow />
                          </a>
                        </>
                      )}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-10">
            <h3 className="font-mono text-sm text-zinc-500">Requirements</h3>
            <ul className="mt-4 space-y-2 text-sm text-zinc-400">
              {plugin.requirements.map((item) => (
                <li key={item.text} className="flex gap-3">
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  {item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-200 underline decoration-zinc-600 underline-offset-4 transition-colors hover:decoration-zinc-300"
                    >
                      {item.text}
                      <ExternalArrow />
                    </a>
                  ) : (
                    <span>
                      <Rich text={item.text} />
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-10">
            <h3 className="font-mono text-sm text-zinc-500">About</h3>
            <p className="mt-4 text-sm leading-relaxed text-zinc-300">{plugin.about}</p>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-zinc-400">
              {plugin.features.map((feature) => (
                <li key={feature} className="flex gap-3">
                  <span aria-hidden="true" className="text-zinc-600">
                    ·
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
        <div
          ref={fadeBottomRef}
          aria-hidden="true"
          className="pointer-events-none sticky bottom-0 z-10 -mt-10 h-10 bg-linear-to-t from-zinc-950 to-transparent opacity-0 sm:-mt-12 sm:h-12"
        />
      </div>
    </div>,
    document.body,
  )
}

export function PluginGrid({ plugins }: { plugins: Plugin[] }) {
  // The open card, and the element in the grid it grows out of.
  const [open, setOpen] = useState<{ slug: string; origin: HTMLElement } | null>(null)
  const cards = useRef(new Map<string, HTMLButtonElement>())
  const current = open && plugins.find((plugin) => plugin.slug === open.slug)

  // Arriving at /orbit#sightline opens that card, and so does picking it in the menu.
  useEffect(() => {
    const fromHash = () => {
      const slug = window.location.hash.slice(1)
      const origin = cards.current.get(slug)
      if (origin) setOpen({ slug, origin })
    }
    fromHash()
    window.addEventListener("hashchange", fromHash)
    return () => window.removeEventListener("hashchange", fromHash)
  }, [plugins])

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {plugins.map((plugin, i) => (
          <PluginCard
            key={plugin.slug}
            plugin={plugin}
            index={i}
            lifted={open?.slug === plugin.slug}
            onOpen={(origin) => setOpen({ slug: plugin.slug, origin })}
            setElement={(element) => {
              if (element) cards.current.set(plugin.slug, element)
              else cards.current.delete(plugin.slug)
            }}
          />
        ))}
      </div>
      {open && current && (
        <PluginDialog
          key={current.slug}
          plugin={current}
          origin={open.origin}
          onClosed={() => setOpen(null)}
        />
      )}
    </>
  )
}
