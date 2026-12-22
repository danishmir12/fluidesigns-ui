"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText } from "@/lib/demo";
import { RESIDENCY } from "@/lib/security-samples";
import { RESIDENCY_MAP_BASE_TOKENS, RESIDENCY_MAP_SIZES, RESIDENCY_MAP_VARIANTS, ResidencyMap, residencyMapTokensToStyle, resolveResidencyMapTokens } from "./residency-map";
import type { ResidencyMapStatus, ResidencyMapVariant } from "./types";

const REGIONS = [
  { label: "Europe", value: "eu" },
  { label: "United States", value: "us" },
  { label: "India", value: "in" },
];
/** "outside" moves one backup to a closed place. */
const sampleOf = (region: string, status: string) => {
  const sample = RESIDENCY[region as keyof typeof RESIDENCY];
  if (status !== "outside") return sample;
  const closed = sample.sites.find((s) => !s.open)!;
  return { ...sample, data: sample.data.map((d) => (d.id === "weights" ? { ...d, copy: closed.id } : d)) };
};

export const residencyMapDefinition = kitDefinition({
  slug: "residency-map",
  name: "Residency map",
  description:
    "Where each kind of data is stored and backed up, on a map with the boundary drawn in. Pick data to see its route, or a place to see what it holds. Closed places say how many attempts were stopped.",
  file: "residency-map",
  component: "ResidencyMap",
  selector: ".fdzm",
  resolve: resolveResidencyMapTokens,
  toStyle: residencyMapTokensToStyle,
  baseTokens: RESIDENCY_MAP_BASE_TOKENS,
  sizes: RESIDENCY_MAP_SIZES,
  variants: RESIDENCY_MAP_VARIANTS,
  defaultVariant: "map",
  readyLabel: "Inside the boundary",
  states: [
    { value: "outside", label: "Outside the boundary", description: "A backup sits somewhere closed" },
    { value: "loading", label: "Loading", description: "Skeleton while places are fetched" },
  ],
  stateToProp: (s) => (s === "outside" ? "ready" : s),
  options: { region: "eu" },
  contentControls: [
    {
      type: "segmented",
      key: "region",
      label: "Boundary",
      options: REGIONS,
    },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "dotSize", label: "Map dots", min: 0.3, max: 0.95, step: 0.05, when: (c) => c.variant !== "ledger" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#1f6f5c", "#6d4bb0", "#181d2e"] },
        { type: "color", key: "landColor", label: "Land", swatches: ["#dde1ec", "#e4e0d6", "#d5e3dd"] },
        { type: "color", key: "blockedColor", label: "Closed", swatches: ["#b83a34", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Tinted areas", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, setConfig, tokens, status, info, top }) => {
    const sample = sampleOf(c.region, status);
    return (
      <>
        {top(
          <div className="flex justify-center">
            <div className="inline-flex rounded-xl border border-line bg-surface p-1" role="group" aria-label="Boundary">
              {REGIONS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  data-region={r.value}
                  aria-pressed={c.region === r.value}
                  onClick={() => setConfig({ region: r.value })}
                  className={`rounded-lg px-4 py-2 text-[13.5px] font-medium ${c.region === r.value ? "bg-accent text-on-accent" : "text-muted hover:text-ink"}`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>,
        )}
        <div style={{ maxWidth: c.variant === "mini" ? 460 : 860 }}>
          <ResidencyMap
            key={c.region + status}
            {...sample}
            variant={c.variant as ResidencyMapVariant}
            size={c.size}
            status={(status === "outside" ? "ready" : status) as ResidencyMapStatus}
            tokens={tokens}
          />
        </div>
        {info(<p>Click a pin, a row or a closed place. Click it again to clear.</p>)}
      </>
    );
  },
  usage: (c, _tok, status) => {
    const sample = sampleOf(c.region, status);
    return {
      types: ["ResidencyData", "ResidencySite"],
      data: `const sites: ResidencySite[] = ${ts(sample.sites)};
const data: ResidencyData[] = ${ts(sample.data)};`,
      props: { zone: sample.zone, zoneLabel: sample.zoneLabel, sites: raw("sites"), data: raw("data") },
    };
  },
  reactNote: "Client component. The land grid is part of the file, so there is no map library, key or network request.",
  props: [
    { name: "zone", type: '"eu" | "us" | "in" | "world"', description: "Area to tint. The EU zone is the European Economic Area." },
    { name: "zoneLabel", type: "string", description: "How the boundary reads in a sentence, e.g. the EU." },
    { name: "sites", type: "ResidencySite[]", description: "Places with coordinates, who runs them, and whether they are open." },
    { name: "data", type: "ResidencyData[]", description: "Kinds of data with home, backup and how long they are kept." },
    { name: "bounds", type: "[west, south, east, north]", description: "Part of the world to show. Defaults to the zone." },
    { name: "onSelect", type: "({ dataId, siteId }) => void", description: "Called when something is picked or cleared." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while places are fetched." },
    { name: "variant", type: '"map" | "ledger" | "mini"', default: '"map"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<ResidencyMapTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Name who runs each place. Your own servers and a vendor's cloud are different answers.", "List closed places too, with the attempts that were stopped."],
    avoid: ["Calling a region compliant because of its flag. Say what is stored there.", "Leaving backups out. Reviewers ask about those first."],
    accessibility: [
      "Everything on the map is also in the list, so the map is never the only way in.",
      "Pins and rows are buttons; what they show is announced.",
      "Closed places are named closed, not only drawn in red.",
    ],
  },
  features: [{ title: "The answer on a map", items: ["Home to backup, drawn as a route", "Closed places and stopped attempts", "No map service: the dots ship with the component"] }],
  demo: {
    steps: [
      { action: "wait", label: "Everything stays inside the boundary", hold: 1300 },
      { action: "click", target: byText(".fdzm-data button", "Prompts"), label: "Where prompts live, and their backup", hold: 1900 },
      { action: "click", target: byText(".fdzm-pin", "Rotterdam"), label: "What the hospital's own servers hold", hold: 1900 },
      { action: "click", target: byText(".fdzm-closed button", "Virginia"), label: "A closed place, and what was stopped", hold: 2000 },
    ],
  },
});
