import { ExternalArrow } from "@/components/external-arrow"
import { site, social } from "@/content/site"
import { cn } from "@/lib/utils"

/** `wide` matches pages laid out wider than the home page (/orbit). */
export function SiteFooter({ wide = false, className }: { wide?: boolean; className?: string }) {
  return (
    <footer data-warp className={cn("relative px-6 pb-10 sm:px-12", className)}>
      <div
        className={cn(
          "mx-auto flex flex-wrap items-center justify-between gap-4 font-mono text-xs text-zinc-600",
          wide ? "max-w-7xl" : "max-w-5xl",
        )}
      >
        <span>{site.name}</span>
        <ul className="flex gap-4">
          {social.map((link) => (
            <li key={link.href}>
              {/* GitHub and LinkedIn open in a new tab, with their ↗; Email opens the mail app. */}
              {link.href.startsWith("http") ? (
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-zinc-300"
                >
                  {link.label.toLowerCase()}
                  <ExternalArrow />
                </a>
              ) : (
                <a href={link.href} className="transition-colors hover:text-zinc-300">
                  {link.label.toLowerCase()}
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
