// Reads one file from a release of a PRIVATE GitHub repository, server side only: the
// token must never reach the browser, so nothing here may be imported by a client component.
// GitHub's docs: https://docs.github.com/en/rest/releases/assets#get-a-release-asset

const API = "https://api.github.com"
const TIMEOUT_MS = 10_000

export type PrivateRelease = { repo: string; tag: string; asset: string }

/** GitHub's answer for the file: a redirect to a short-lived signed address, or the file itself. */
export async function fetchPrivateAsset({ repo, tag, asset }: PrivateRelease): Promise<Response> {
  const token = process.env.GITHUB_DOWNLOADS_TOKEN
  if (!token) throw new Error("GITHUB_DOWNLOADS_TOKEN is not set")

  const github = (path: string, accept: string) =>
    fetch(`${API}/repos/${repo}/releases/${path}`, {
      headers: {
        Accept: accept,
        Authorization: `Bearer ${token}`,
        "User-Agent": "plugin-downloads",
        "X-GitHub-Api-Version": "2026-03-10",
      },
      cache: "no-store",
      // The signed address goes to the visitor; the server doesn't fetch the file itself.
      redirect: "manual",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })

  // The file is asked for by id, and the release says which id it has.
  const release = await github(`tags/${tag}`, "application/vnd.github+json")
  if (!release.ok) throw new Error(`release ${repo} ${tag}: GitHub answered ${release.status}`)
  const { assets } = (await release.json()) as { assets: { id: number; name: string }[] }
  const found = assets.find((item) => item.name === asset)
  if (!found) throw new Error(`release ${repo} ${tag} has no file named ${asset}`)

  const file = await github(`assets/${found.id}`, "application/octet-stream")
  const redirected = file.status === 302 && file.headers.has("location")
  if (!redirected && file.status !== 200) {
    throw new Error(`file ${asset}: GitHub answered ${file.status}`)
  }
  return file
}
