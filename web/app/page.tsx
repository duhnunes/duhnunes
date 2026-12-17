import { FallHero } from "@/components/fall-hero"
import { LimboFade } from "@/components/limbo-fade"
import { ToolCard } from "@/components/tool-card"
import { SiteFooter } from "@/components/site-footer"
import { SiteNav } from "@/components/site-nav"
import { WarpSpace } from "@/components/warp-space"
import { tools } from "@/content/site"

export default function Home() {
  return (
    <>
      <SiteNav page="home" />
      <LimboFade />
      <WarpSpace />
      {/* The sky's grey behind the black hole, outside what flies away in a warp: it
          never slides in as a box, it only darkens to black and lightens back. */}
      <div data-warp-sky aria-hidden="true" className="fixed inset-0 -z-10 bg-[#0a0a0a]" />
      {/* What flies away is marked inside: the hero text, the limbo and the footer.
          The black hole's canvas stays put and shifts its own drawing instead. */}
      <main id="top">
        <FallHero />
        <section id="tools" data-warp aria-label="Tools" className="min-h-svh bg-black px-6 pt-24 pb-16 sm:px-12">
          <div className="mx-auto max-w-5xl">
            <p className="font-mono text-sm text-zinc-600">~/limbo</p>
            <h2 className="sr-only">Tools</h2>
            <div className="mt-8 grid gap-4 md:grid-cols-[1.25fr_1fr]">
              {tools.map((tool, i) => (
                <ToolCard
                  key={tool.name}
                  tool={tool}
                  index={i}
                  // Three tools: RDX holds the whole left column, the others stack beside it.
                  // Any other count fills the grid two by two, in order.
                  className={i === 0 && tools.length === 3 ? "md:row-span-2 md:min-h-80" : undefined}
                />
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter className="bg-black" />
    </>
  )
}
