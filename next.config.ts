import type { NextConfig } from "next";
import { levelSections } from "./src/registry/navigation";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Components moved from /components/<slug> into /atoms, /molecules and /pages.
  // Old links (including shared ?config= links) keep working.
  async redirects() {
    return levelSections().flatMap((section) =>
      section.items.map((item) => ({ source: `/components/${item.slug}`, destination: `${section.base}/${item.slug}`, permanent: true })),
    );
  },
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
