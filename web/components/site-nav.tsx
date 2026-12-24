"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, useSyncExternalStore, type MouseEvent } from "react"

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import { ExternalArrow } from "@/components/external-arrow"
import { downloadPath, plugins } from "@/content/plugins"
import { site, social, tools } from "@/content/site"
import { leave, type Direction } from "@/lib/warp"

// The browser's smooth scroll starts fast and eases out. Going up to #top, the
// fall plays backwards in that slow tail, which feels right. Going down, the
// whole fall would rush by in the first ~200ms, so the dive to #tools starts
// slowly instead and gives the fall about the same time as the way back out.
const DIVE_MS = 1100
const INTERRUPT = ["wheel", "touchstart", "keydown"] as const
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)

function dive(target: Element) {
  const from = window.scrollY
  const to = from + target.getBoundingClientRect().top
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo({ top: to, behavior: "instant" })
    return
  }
  const start = performance.now()
  let frame = 0
  let listening = false
  // Any wheel, touch or key hands the scroll back to the visitor.
  const stop = () => {
    cancelAnimationFrame(frame)
    for (const type of INTERRUPT) window.removeEventListener(type, stop)
  }
  const step = (now: number) => {
    // Listen from the first frame on, so the Enter that picked "Limbo" in the
    // menu (still bubbling now) doesn't cancel the dive it started.
    if (!listening) {
      listening = true
      for (const type of INTERRUPT) window.addEventListener(type, stop, { passive: true })
    }
    const p = Math.min(1, (now - start) / DIVE_MS)
    window.scrollTo({ top: from + (to - from) * easeInOutCubic(p), behavior: "instant" })
    if (p < 1) frame = requestAnimationFrame(step)
    else stop()
  }
  frame = requestAnimationFrame(step)
}

function go(href: string) {
  if (href === "#tools") {
    const target = document.querySelector(href)
    if (target) dive(target)
    history.pushState(null, "", href)
  } else if (href.startsWith("#")) document.querySelector(href)?.scrollIntoView({ behavior: "smooth" })
  // mailto, and a plugin's download (the file arrives, the page stays).
  else if (href.startsWith("mailto:") || href.endsWith("/download")) window.location.href = href
  else window.open(href, "_blank", "noopener,noreferrer")
}

/** In the menu, the ↗ sits at the item's right edge, for the ones that open a new tab. */
function MenuArrow({ href }: { href: string }) {
  if (!href.startsWith("http")) return null
  // The shortcut slot: pinned right, and the item's unused check mark steps aside.
  return (
    <CommandShortcut>
      <ExternalArrow className="ml-0 size-4" />
    </CommandShortcut>
  )
}

/** "home" is the black hole and the limbo; "orbit" lies off to its right. */
export type Page = "home" | "orbit"

const noSubscribe = () => () => {}

export function SiteNav({ page }: { page: Page }) {
  const router = useRouter()
  const [open, setOpenState] = useState(false)
  const [query, setQuery] = useState("")
  // Every visit to the menu starts with an empty search.
  const setOpen = (value: boolean | ((value: boolean) => boolean)) => {
    setOpenState(value)
    setQuery("")
  }
  const shortcut = useSyncExternalStore(
    noSubscribe,
    () => (/Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘K" : "Ctrl K"),
    () => "Ctrl K",
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // The browser's forward button returns to #tools with its own fast scroll.
  // It fires popstate before it starts scrolling, so the dive takes over; Back
  // keeps the native smooth scroll up, which already feels right.
  useEffect(() => {
    if (page !== "home") return
    const onPopState = () => {
      if (window.location.hash !== "#tools") return
      const target = document.querySelector("#tools")
      if (target) dive(target)
    }
    window.addEventListener("popstate", onPopState)
    return () => window.removeEventListener("popstate", onPopState)
  }, [page])

  /** Flies to the other page: right towards /orbit, left back home. */
  const warp = (href: string) => {
    const direction: Direction = href.startsWith("/orbit") ? 1 : -1
    const hash = href.includes("#") ? href.slice(href.indexOf("#")) : ""
    leave(direction, hash, () => router.push(href, { scroll: false }))
  }
  // A plain click warps; a middle or modified click opens the link as usual.
  const onWarpClick = (href: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    warp(href)
  }

  const run = (href: string) => {
    setOpen(false)
    if (href.startsWith("/") && !href.endsWith("/download")) {
      // A plugin on the page already open: the grid opens it from the address.
      if (page === "orbit" && href.startsWith("/orbit#")) window.location.hash = href.slice(7)
      else if (!(page === "orbit" && href === "/orbit")) warp(href)
    } else if (page === "orbit" && href.startsWith("#")) warp(`/${href === "#top" ? "" : href}`)
    else go(href)
  }

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-20 flex items-center justify-between gap-4 px-6 py-4 text-sm whitespace-nowrap sm:px-12">
        {page === "home" ? (
          <a href="#top" className="font-mono text-zinc-50">
            {site.domain}
          </a>
        ) : (
          <Link href="/" onClick={onWarpClick("/")} className="font-mono text-zinc-50">
            {site.domain}
          </Link>
        )}
        <nav className="surface-in-late flex items-center gap-5 text-zinc-400">
          {page === "home" ? (
            <a
              href="#tools"
              onClick={(event) => {
                event.preventDefault()
                go("#tools")
              }}
              className="transition-colors hover:text-zinc-50"
            >
              limbo
            </a>
          ) : (
            <Link href="/#tools" onClick={onWarpClick("/#tools")} className="transition-colors hover:text-zinc-50">
              limbo
            </Link>
          )}
          {page === "home" ? (
            <Link href="/orbit" onClick={onWarpClick("/orbit")} className="transition-colors hover:text-zinc-50">
              orbit
            </Link>
          ) : (
            <span aria-current="page" className="text-zinc-50">
              orbit
            </span>
          )}
          {/* No room on a narrow phone; it's in the menu and the footer too. */}
          <a
            href={social[0].href}
            className="transition-colors hover:text-zinc-50 max-[399px]:hidden"
            target="_blank"
            rel="noopener noreferrer"
          >
            github
            <ExternalArrow />
          </a>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="rounded-md border border-zinc-700 px-1.5 py-0.5 font-mono text-xs transition-colors hover:border-zinc-500 hover:text-zinc-50"
            aria-label="Open command menu"
          >
            <span className="hidden sm:inline">{shortcut}</span>
            <span className="sm:hidden">menu</span>
          </button>
        </nav>
      </header>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Command menu"
        description="Jump to a tool or a link"
      >
        <Command>
          <CommandInput placeholder="Where to?" value={query} onValueChange={setQuery} />
          <CommandList>
            <CommandEmpty>Nothing here. Just the void.</CommandEmpty>
            <CommandGroup heading="Navigate">
              <CommandItem onSelect={() => run("#tools")}>Limbo</CommandItem>
              <CommandItem onSelect={() => run("/orbit")}>Orbit</CommandItem>
              <CommandItem onSelect={() => run("#top")}>Back to the surface</CommandItem>
            </CommandGroup>
            <CommandGroup heading="Tools">
              {tools.flatMap((tool) =>
                tool.links.map((link) => (
                  <CommandItem key={link.href} onSelect={() => run(link.href)}>
                    {link.label}
                    <MenuArrow href={link.href} />
                  </CommandItem>
                )),
              )}
            </CommandGroup>
            <CommandGroup heading="Plugins">
              {plugins.flatMap((plugin) => [
                <CommandItem key={plugin.slug} onSelect={() => run(`/orbit#${plugin.slug}`)}>
                  {plugin.name}
                </CommandItem>,
                <CommandItem key={`${plugin.slug}-download`} onSelect={() => run(downloadPath(plugin))}>
                  Download {plugin.name}
                </CommandItem>,
              ])}
            </CommandGroup>
            <CommandGroup heading="Elsewhere">
              {social.map((link) => (
                <CommandItem key={link.href} onSelect={() => run(link.href)}>
                  {link.label}
                  <MenuArrow href={link.href} />
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  )
}
