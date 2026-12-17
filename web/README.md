# duhnunes.dev

Personal site of DuH Nunes. Next.js, Tailwind CSS and shadcn/ui.

```bash
pnpm install
pnpm dev
```

- `content/site.ts`: copy, tools and links (RDX first; only released tools).
- `content/plugins.ts`: the plugins on /orbit, with everything each card opens into.
- `lib/black-hole.ts`: the Canvas 2D black hole.
- `lib/warp.ts`: the sideways jump between the home page and /orbit.
- `components/fall-hero.tsx`: scroll-linked fall into the hole.
- `components/tool-card.tsx`: cards whose border is traced by a streak of light.
- `components/plugin-grid.tsx`: the plugin cards, each opening in place into a modal.

After changing the name, tagline or tools, regenerate the link preview: `node scripts/make-og.mjs`.

On Vercel, set the project's Root Directory to `web`.
