import { connection } from "next/server"

import { plugins } from "@/content/plugins"
import { fetchPrivateAsset } from "@/lib/private-release"

// Downloads of the plugins whose repository is private. The ones with a public file never
// get here: next.config.ts redirects them first. The address only picks a plugin from our
// own list, so the token can't be used to reach anything else.
export async function GET(_request: Request, { params }: RouteContext<"/orbit/[slug]/download">) {
  // Always at request time: each visitor needs a fresh signed address.
  await connection()
  const { slug } = await params
  const download = plugins.find((plugin) => plugin.slug === slug)?.download
  if (!download || !("release" in download)) return new Response("Not found.", { status: 404 })

  try {
    const file = await fetchPrivateAsset(download.release)
    const location = file.headers.get("location")
    if (location) {
      return new Response(null, {
        status: 302,
        headers: { Location: location, "Cache-Control": "no-store" },
      })
    }
    return new Response(file.body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${download.release.asset}"`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    // Most likely the token expired. The reason goes to the server's log, not to the visitor.
    console.error(`[download] ${slug}:`, error)
    return new Response("This download isn't available right now. Please try again later.", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    })
  }
}
