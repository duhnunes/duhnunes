import type { Metadata } from "next"

import { PluginGrid } from "@/components/plugin-grid"
import { SiteFooter } from "@/components/site-footer"
import { SiteNav } from "@/components/site-nav"
import { WarpSpace } from "@/components/warp-space"
import { plugins } from "@/content/plugins"
import { site } from "@/content/site"

const title = `Orbit · ${site.name}`
const description = "Plugins for American Truck Simulator and Euro Truck Simulator 2, by DuH Nunes."

export const metadata: Metadata = {
  title,
  description,
  openGraph: { type: "website", siteName: site.domain, title, description },
}

// Far off to the right of the black hole: the plugins, drifting in open space.
export default function Orbit() {
  return (
    <>
      <SiteNav page="orbit" />
      <WarpSpace ambient />
      <main data-warp className="relative min-h-svh px-6 pt-28 pb-16 sm:px-12">
        {/* Wider than the home page: three cards side by side need the room. */}
        <div className="mx-auto max-w-7xl">
          <p className="font-mono text-sm text-zinc-600">~/orbit</p>
          <h1 className="sr-only">Plugins</h1>
          <div className="mt-8">
            <PluginGrid plugins={plugins} />
          </div>
        </div>
      </main>
      <SiteFooter wide />
    </>
  )
}
