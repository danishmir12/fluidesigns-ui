import type { NextConfig } from "next";
import { NAVIGATION, hrefFor } from "./src/registry/navigation";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Links from before the site was reorganised into /components, /screens and
  // /category keep working. The archived atoms / molecules / pages library
  // (archive/atomic-library) has no replacement, so its links land on /components.
  // Temporary, so the paths can be reused.
  async redirects() {
    const layers = NAVIGATION.filter((s) => s.base !== "/foundations");
    return [
      ...layers.flatMap((s) => {
        const old = s.base.replace("/category", "");
        return [
          { source: old, destination: s.base, permanent: false },
          ...s.items.map((i) => ({ source: `${old}/${i.slug}`, destination: hrefFor(i.slug)!, permanent: false })),
        ];
      }),
      ...["/atoms", "/molecules", "/pages"].flatMap((p) => [
        { source: p, destination: "/components", permanent: false },
        { source: `${p}/:path*`, destination: "/components", permanent: false },
      ]),
    ];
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
