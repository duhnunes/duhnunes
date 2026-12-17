import type { NextConfig } from "next";

import { downloadPath, plugins } from "./content/plugins";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Each plugin's download keeps the site's address (/orbit/sightline/download)
  // and sends the visitor on to the real file. Temporary (307), so it can change.
  redirects() {
    return plugins.map((plugin) => ({
      source: downloadPath(plugin),
      destination: plugin.download.file,
      permanent: false,
    }));
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
