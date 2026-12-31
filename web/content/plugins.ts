// Plugins shown on /orbit. Each opens into a card with everything a player needs:
// the download, how to install, the requirements and what it does. No docs site.
// In `install` and `requirements`, text between backticks is shown as code.

export type Plugin = {
  /** Also the card's address: /orbit#<slug> opens it. */
  slug: string
  name: string
  /** The short text on the closed card. */
  description: string
  label: string
  /**
   * Shown in a 3:1 banner frame, cropped to fit. `position` picks the part that stays
   * in view (CSS object-position, e.g. "center top"); the center by default.
   * Without one, the open card starts at the download.
   */
  image?: { src: string; alt: string; position?: string }
  /**
   * Visitors always see the site's own address, /orbit/<slug>/download. A public zip is a
   * `file`, its real address, which next.config.ts redirects to. A zip in a private
   * repository is a `release`, which app/orbit/[slug]/download/route.ts gets with a token.
   */
  download: { label: string } & (
    | { file: string }
    | { release: { repo: string; tag: string; asset: string } }
  )
  /** Version, platform and renderer, shown under the download button. */
  meta: string
  install: { title: string; text: string; link?: { label: string; href: string } }[]
  requirements: { text: string; href?: string }[]
  about: string
  features: string[]
  video?: { label: string; href: string }
}

/** The site's own download address for a plugin (see `download` above). */
export const downloadPath = (plugin: Plugin) => `/orbit/${plugin.slug}/download`

// A new release of a plugin is one line here: the zip is named after its version.
const SIGHTLINE = "1.1.1"
const FLEETYARD = "0.1.2"

export const plugins: Plugin[] = [
  {
    slug: "sightline",
    name: "Sightline",
    description: "Your multi-monitor setup, edited inside the game.",
    label: "@sightline",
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
        text: "Put the `tspe` folder from the zip in the game's `bin\\win_x64`, so the plugin ends up in `bin\\win_x64\\tspe\\sightline\\`. The game can stay open: TSPE loads the plugin by itself, and does the same when you update it.",
      },
      {
        title: "Open Sightline",
        text: "In the game, press `Ctrl + Shift + M`.",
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
  {
    slug: "fleetyard",
    name: "Fleetyard",
    description: "Leave your trucks, trailers and cars parked in the world, and come back for them.",
    label: "@fleetyard",
    image: {
      src: "/plugins/fleetyard-row.webp",
      alt: "Two trucks, a trailer, a pickup and an orange muscle car parked side by side at sunset in American Truck Simulator.",
    },
    download: {
      label: "Download Fleetyard",
      release: {
        repo: "duhnunes/fleetyard",
        tag: `v${FLEETYARD}`,
        asset: `Fleetyard-${FLEETYARD}.zip`,
      },
    },
    meta: `Version ${FLEETYARD} · Windows · Single player`,
    install: [
      {
        title: "Back up your profile",
        text: "With the game closed, copy your `profiles` folder somewhere safe; the README in the zip says where it is.",
      },
      {
        title: "Install TSPE",
        text: "Fleetyard runs on TSPE, the plugin layer for ATS and ETS2. It needs version 1.1.0 or newer, once per game.",
        link: { label: "Get TSPE", href: "https://tspe.duhnunes.dev" },
      },
      {
        title: "Copy one folder",
        text: "Put the `tspe` folder from the zip in the game's `bin\\win_x64`, so the plugin ends up in `bin\\win_x64\\tspe\\fleetyard\\`. To update, copy it over the old one: what you parked stays.",
      },
      {
        title: "Park something",
        text: "There are no keys to learn. Detach your trailer, choose another one in the Trailer Manager, and the first stays where you left it.",
      },
    ],
    requirements: [
      { text: "American Truck Simulator or Euro Truck Simulator 2, 64-bit, on Windows" },
      { text: "TSPE 1.1.0 or newer", href: "https://tspe.duhnunes.dev" },
      { text: "Made for ATS 1.62.3.2 and ETS2 1.62.4.2. On a version it doesn't know, it stays off and says so in the console" },
      { text: "Cars and buses need the game's own DLC for them. Fleetyard doesn't unlock anything" },
    ],
    about:
      "Your fleet doesn't have to wait in the garage. Take another truck or trailer, and the one you had stays parked where you left it, more than one at a time, until you come back for it.",
    features: [
      "Trailers: detach one anywhere and take another. To pull the first again, back your truck under it and couple.",
      "Trucks: choose another in the Truck Manager, and the old one stays where it was, with its trailer.",
      "Up to 10 trucks, cars and buses parked at once, a limit you can change. Trailers have none.",
      "The managers' maps show where everything is parked. Vehicles in the same place share one icon, with a list.",
      "What is parked and far from you costs less FPS: you still see it, but its physics rests until you come near.",
      "Quick travel or a tow moves your truck, and a detached trailer stays where you left it.",
      "What is new since 0.1.0 was tested only in ATS. In ETS2 only 0.1.0 was tried in the game, so tell me if something goes wrong there.",
      "Buses are the newest part: a player tried them in ETS2, with 0.1.0, and found no apparent problems.",
      "Free to use. Please don't redistribute it: this page is its official source.",
    ],
  },
]
