// Renders src/app/opengraph-image.png (the link preview) with the site's own
// black hole engine, and the name, tagline and tools from src/content/site.ts.
// Run from web/ after changing any of them: node scripts/make-og.mjs
// Needs Microsoft Edge (Windows) for the headless screenshot.

import { execFile } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

import ts from "typescript"

const EDGE = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
const OUT = "src/app/opengraph-image.png"
// A little way into the fall: the hole sits in its corner, a bit bigger than at rest.
const FALL = 0.1

const transpile = (file) =>
  ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText

const dir = mkdtempSync(join(tmpdir(), "og-"))
try {
  // The site's content, as a plain module we can import here.
  writeFileSync(join(dir, "site.mjs"), transpile("src/content/site.ts"))
  const { site, heroTools } = await import(pathToFileURL(join(dir, "site.mjs")).href)
  // The engine, as a classic script for the page (no imports, no exports).
  writeFileSync(join(dir, "black-hole.js"), transpile("src/lib/black-hole.ts").replace(/^export\s+/gm, ""))

  const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  const toolLine = heroTools.map((t) => t.name.toLowerCase().replace(/ /g, "-")).join(" · ")
  writeFileSync(
    join(dir, "og.html"),
    `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono&display=block" rel="stylesheet">
<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0a0a0a}
canvas{position:absolute;inset:0;width:1200px;height:630px}
.t{position:absolute;left:72px;bottom:84px;font-family:Geist,sans-serif}
.n{font-size:76px;font-weight:500;letter-spacing:-0.03em;color:#fafafa}
.s{font-size:28px;color:#a1a1aa;margin-top:10px}
.d{position:absolute;left:72px;top:64px;font-family:'Geist Mono',monospace;font-size:26px;color:#fafafa}
.p{font-family:'Geist Mono',monospace;font-size:22px;color:#71717a;margin-top:26px}</style></head>
<body><canvas id="c"></canvas>
<div class="d">${escape(site.domain)}</div>
<div class="t"><div class="n">${escape(site.name)}</div><div class="s">${escape(site.tagline)}</div><div class="p">${escape(toolLine)}</div></div>
<script src="black-hole.js"></script>
<script>createBlackHole(document.getElementById('c'),{reducedMotion:true}).setFall(${FALL})</script>
</body></html>`,
  )

  const shot = join(dir, "og.png")
  // Edge's headless mode returns before the file is written, so wait for it.
  execFile(EDGE, [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--window-size=1200,630",
    "--virtual-time-budget=4000",
    `--user-data-dir=${join(dir, "profile")}`,
    `--screenshot=${shot}`,
    pathToFileURL(join(dir, "og.html")).href,
  ])
  const deadline = Date.now() + 60_000
  while (!(existsSync(shot) && statSync(shot).size > 0)) {
    if (Date.now() > deadline) throw new Error("Edge did not write the screenshot in 60s")
    await new Promise((r) => setTimeout(r, 500))
  }
  await new Promise((r) => setTimeout(r, 500))
  writeFileSync(OUT, readFileSync(shot))
  console.log(`wrote ${OUT}: ${site.tagline} | ${toolLine}`)
} finally {
  // Edge may still hold its profile for a moment; leftovers in the temp dir are harmless.
  try {
    rmSync(dir, { recursive: true, force: true })
  } catch {}
}
