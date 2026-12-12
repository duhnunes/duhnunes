// Public copy and links. Keep RDX first, and list only released tools.
// Card labels are "@" mentions of the tool (@lexibase/rdx, @sightline), not URLs.

export type Tool = {
  name: string
  description: string
  href: string
  label: string
  // Listed under the name in the hero and the link preview. Defaults to true.
  inHero?: boolean
  links: { label: string; href: string }[]
}

export const site = {
  name: "DuH Nunes",
  domain: "duhnunes.dev",
  tagline: "truck driver · dev · bearded",
  description:
    "DuH Nunes builds tools: RDX, a documentation framework, TSPE, a plugin framework for the truck simulators, SCS IntelliSense and Sightline.",
}

export const tools: Tool[] = [
  {
    name: "RDX",
    description:
      "A documentation framework built with Next.js, Tailwind CSS and shadcn/ui. Versioning, i18n and search out of the box.",
    href: "https://github.com/lexibase/rdx",
    label: "@lexibase/rdx",
    links: [{ label: "RDX on GitHub", href: "https://github.com/lexibase/rdx" }],
  },
  {
    name: "TSPE",
    description:
      "A plugin framework for American Truck Simulator and Euro Truck Simulator 2. Reload plugins while you drive; a crashing plugin is turned off, not the game.",
    href: "https://tspe.duhnunes.dev",
    label: "@tspe",
    links: [
      { label: "TSPE docs", href: "https://tspe.duhnunes.dev" },
      { label: "Download TSPE", href: "https://tspe.duhnunes.dev/download" },
    ],
  },
  {
    name: "SCS IntelliSense",
    description:
      "Language support for SCS Software game files in VS Code, with diagnostics and formatting.",
    href: "https://docs.duhnunes.dev/scs-intellisense",
    label: "@scs-intellisense",
    links: [
      { label: "SCS IntelliSense docs", href: "https://docs.duhnunes.dev/scs-intellisense" },
      { label: "SCS IntelliSense on GitHub", href: "https://github.com/duhnunes/scs-intellisense" },
    ],
  },
  {
    name: "Sightline",
    description:
      "An in-game multi-monitor editor for American Truck Simulator and Euro Truck Simulator 2. Drag your views and every change applies live.",
    href: "https://docs.duhnunes.dev/sightline",
    label: "@sightline",
    inHero: false,
    links: [
      { label: "Sightline docs", href: "https://docs.duhnunes.dev/sightline" },
      { label: "Download Sightline", href: "https://docs.duhnunes.dev/sightline/download" },
    ],
  },
]

// The tools named under "DuH Nunes" in the hero and the link preview.
export const heroTools = tools.filter((tool) => tool.inHero !== false)

export const social = [
  { label: "GitHub", href: "https://github.com/duhnunes" },
  { label: "LinkedIn", href: "https://linkedin.com/in/duhnunes/" },
  { label: "Email", href: "mailto:duhnunes.dev@gmail.com" },
]
