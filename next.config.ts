import type { NextConfig } from "next";
import { LIBRARY } from "./src/registry/navigation";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // The library was trimmed to a few components in December 2026. Links to what
  // was archived (archive/) land on the component that replaced it, or on the
  // list. Temporary, so the paths can be reused.
  async redirects() {
    const archived = [
      "review-queue-bar", "review-decision", "guideline-card", "licence-record", "access-ledger", "evidence-pack",
      "model-placement", "trust-check", "traffic-split", "live-logs", "sign-on-policy", "role-matrix", "residency-map",
      "key-custody", "certification-shelf", "audit-export", "spend-forecast", "spend-limit", "cost-breakdown", "spend-alerts",
      "run-controls", "run-steps", "step-reasoning", "run-meter",
    ];
    const gone = ["/screens", "/category", "/data", "/private-ai", "/evals", "/agents", "/atoms", "/molecules", "/pages"];
    return [
      ...["/components", "/previews", "/data"].map((p) => ({ source: `${p}/annotation-player`, destination: `${p === "/data" ? "/components" : p}/video-annotation`, permanent: false })),
      ...["/components", "/previews", "/data"].map((p) => ({ source: `${p}/security-access`, destination: `${p === "/data" ? "/components" : p}/access-table`, permanent: false })),
      ...LIBRARY.map((i) => ({ source: `/data/${i.slug}`, destination: `/components/${i.slug}`, permanent: false })),
      ...["/components", "/previews"].flatMap((p) => archived.map((slug) => ({ source: `${p}/${slug}`, destination: p, permanent: false }))),
      ...gone.flatMap((p) => [p, `${p}/:path*`].map((source) => ({ source, destination: "/components", permanent: false }))),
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
