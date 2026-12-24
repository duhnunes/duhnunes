// Plugins shown on /orbit. Each opens into a card with everything a player needs:
// the download, how to install, the requirements and what it does. No docs site.
// In `install` and `requirements`, text between backticks is shown as code.

import type { Planet } from "@/components/badges/plugin-badge"

export type Plugin = {
  /** Also the card's address: /orbit#<slug> opens it. */
  slug: string
  name: string
  /** The short text on the closed card. */
  description: string
  label: string
  /** Its own planet, drawn on its badge (components/badges/plugin-badge.tsx). */
  planet: Planet
  /**
   * Shown in a 3:1 banner frame, cropped to fit. `position` picks the part that stays
   * in view (CSS object-position, e.g. "center top"); the center by default.
   */
  image: { src: string; alt: string; position?: string }
  /**
   * `file` is where the zip really is. Visitors see the site's own address,
   * /orbit/<slug>/download, which next.config.ts redirects to it.
   */
  download: { label: string; file: string }
  /** Version, platform and renderer, shown under the download button. */
  meta: string
  install: { title: string; text: string; link?: { label: string; href: string } }[]
  requirements: { text: string; href?: string }[]
  about: string
  features: string[]
  video?: { label: string; href: string }
}

/** The site's own download address for a plugin (redirected in next.config.ts). */
export const downloadPath = (plugin: Plugin) => `/orbit/${plugin.slug}/download`

// A new Sightline release is this one line: the zip is named after its version.
const SIGHTLINE = "1.1.1"

export const plugins: Plugin[] = [
  {
    slug: "sightline",
    name: "Sightline",
    description: "Your multi-monitor setup, edited inside the game.",
    label: "@sightline",
    planet: "ringed",
    image: {
      src: "/plugins/sightline-views.webp",
      alt: "Sightline's Views panel open inside American Truck Simulator, over the cab of a truck.",
      // Keeps the window's title bar in the banner.
      position: "center 30%",
    },
    download: {
      label: "Download Sightline",
      file: `https://github.com/duhnunes/sightline/releases/download/v${SIGHTLINE}/sightline.${SIGHTLINE}.zip`,
    },
    meta: `Version ${SIGHTLINE} · Windows · DirectX 11`,
    install: [
      {
        title: "Install TSPE",
        text: "Sightline runs on TSPE, the plugin layer for ATS and ETS2. Install it once per game.",
        link: { label: "Get TSPE", href: "https://tspe.duhnunes.dev" },
      },
      {
        title: "Copy one folder",
        text: "Close the game. Put the `tspe` folder from the zip in the game's `bin\\win_x64`, so the plugin ends up in `bin\\win_x64\\tspe\\sightline\\`.",
      },
      {
        title: "Open Sightline",
        text: "Start the game and press `Ctrl + Shift + M`.",
      },
      {
        title: "Turn on multi-monitor mode",
        text: "One click: the game saves, closes, and Steam opens it again, ready to edit. Already in multi-monitor mode? Sightline picks up your layout as it is.",
      },
    ],
    requirements: [
      { text: "American Truck Simulator or Euro Truck Simulator 2, 64-bit, on Windows" },
      { text: "The DirectX 11 renderer, the game's default (not DirectX 12 or OpenGL)" },
      { text: "TSPE 1.0 or newer", href: "https://tspe.duhnunes.dev" },
      { text: "Tested on ATS 1.62.2.2 and ETS2 1.62.3.3" },
    ],
    about:
      "The game's custom multi-monitor mode lives in a file you edit by hand and check after a restart. Sightline puts it on the screen, where you can see it.",
    features: [
      "Drag and resize every view over the game. Edges snap to your screens, the other views and the HUD.",
      "Turn, tilt and field of view in degrees, position in percent, camera in meters. Every change applies live.",
      "Panoramas of 2 to 4 views, up to 360° around the truck.",
      "Eyefinity and Surround: say how many screens are joined, and views snap to where they meet.",
      "A field of view calculator, and Ctrl + arrows or Ctrl + 1–9 to jump between views.",
      "Undo and redo, layouts you share as plain .sii files, and a copy of your file before every Save.",
    ],
    video: { label: "Watch it in action", href: "https://www.youtube.com/watch?v=3TL3EjvBUZk" },
  },
]
