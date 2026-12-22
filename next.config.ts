import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The atoms / molecules / pages library is archived (archive/atomic-library).
  // Its old links land on the home page instead of a 404. Temporary, so the paths can be reused.
  async redirects() {
    return ["/components", "/atoms", "/molecules", "/pages"].flatMap((p) => [
      { source: p, destination: "/", permanent: false },
      { source: `${p}/:path*`, destination: "/", permanent: false },
    ]);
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
