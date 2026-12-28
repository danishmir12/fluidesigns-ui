"use client";

import { useState, type CSSProperties } from "react";
import { Ban, Server } from "lucide-react";
import type { ResidencyData, ResidencyMapProps, ResidencyMapSize, ResidencyMapTokens, ResidencyMapVariant, ResidencySite, ResidencyZone } from "./types";
import "./residency-map.css";

export const RESIDENCY_MAP_BASE_TOKENS: ResidencyMapTokens = {
  radius: 14,
  padding: 18,
  fontSize: 13,
  dotSize: 0.62,
  background: "#ffffff",
  surface: "#f6f7fb",
  borderColor: "#e4e7f0",
  textColor: "#181d2e",
  mutedColor: "#646b82",
  accent: "#3450d8",
  landColor: "#dde1ec",
  blockedColor: "#b83a34",
};

export const RESIDENCY_MAP_SIZES: Record<ResidencyMapSize, Partial<ResidencyMapTokens>> = {
  sm: { fontSize: 12, padding: 14, radius: 12 },
  md: { fontSize: 13, padding: 18, radius: 14 },
  lg: { fontSize: 14, padding: 24, radius: 16 },
};

export const RESIDENCY_MAP_VARIANTS: Record<ResidencyMapVariant, { label: string; description: string }> = {
  map: { label: "Map", description: "Dotted map beside the list of data" },
  ledger: { label: "Ledger", description: "Columns only: data, home, backup, kept for" },
  mini: { label: "Mini", description: "The map with one line under it" },
};

export function resolveResidencyMapTokens(size: ResidencyMapSize = "md", overrides?: Partial<ResidencyMapTokens>): ResidencyMapTokens {
  return { ...RESIDENCY_MAP_BASE_TOKENS, ...RESIDENCY_MAP_SIZES[size], ...overrides };
}

export function residencyMapTokensToStyle(t: Partial<ResidencyMapTokens>): CSSProperties {
  const px = (v: number | undefined) => (v === undefined ? undefined : `${v}px`);
  const style: Record<string, string | undefined> = {
    "--fdzm-radius": px(t.radius),
    "--fdzm-pad": px(t.padding),
    "--fdzm-font": px(t.fontSize),
    "--fdzm-dot": t.dotSize === undefined ? undefined : `${t.dotSize}`,
    "--fdzm-bg": t.background,
    "--fdzm-surface": t.surface,
    "--fdzm-border": t.borderColor,
    "--fdzm-text": t.textColor,
    "--fdzm-muted": t.mutedColor,
    "--fdzm-accent": t.accent,
    "--fdzm-land": t.landColor,
    "--fdzm-blocked": t.blockedColor,
  };
  for (const k of Object.keys(style)) if (style[k] === undefined) delete style[k];
  return style as CSSProperties;
}

/**
 * Land as a grid of dots: Mercator, 1.5 degrees a step, 240 columns from 180° W,
 * 120 rows from 74° N. Each hex digit is four dots; rows are split by "/".
 * Drawn from Natural Earth (public domain).
 */
const LAND = "0000000007e0067200001fffffc000000000000e00007fff400002000000/0000000007e04ee6f8001fffff400000000000040103fffe7e3803000000/0000000007bac7edd8001ffffe800000000000080003fffdffbc00000000/0000000007ffcfcdcc001fffff800000000000180383fffffffc03800000/000000000f7fc60dfc001fffff80000000000038030dfffffffc07f00000/00000000077fc0ceff001ffffd80000000000038075efffffffcaff00000/c0010000007fc0c3ff0003fffec020000000000c0f7ffffffffefff80001/0007c0000007e0c7ff400bfffec0000000f00000073effffffffffffe000/000ffe00603ff8c1ef801fffff80000002e00001077fffffffffffffe000/001fffe37a3ff26187c00bffff0000000ff80000e77fffffffffffffed3c/001ffff6ff8f3379d7e003fffe0000002fff0080731fffffffffffffefbf/807ffffffff0c139c1e007fffc0000003fff8416fbafffffffffffffffff/c03fffffffe0e3f987f00fffe00000003fffe67fffafffffffffffffffff/e01fffffffffffffc4f80fffc00000003fffe4ffff7fffffffffffffffff/ec0fffffffffffff81fe07ff800000007fffe3fffd7fffffffffffffffff/7e2ffffffffffffe03ec0fff000400007ffe4fffffffffffffffffffffff/7cfffffffffffff501e407fc00fe0000fe7e1fffffffffffffffffffffff/187ffffffffffffd8fe007f800fe0000fcfe9fffffffffffffffffffffff/0807fffffffffffbc9f807f8003c0001fcff7ffffffffffffffffffffffc/0407fffffffffff340f803f800300001f9fffffffffffffffffffffffffe/003ffffffffffff0006803f000000003f3ffffffffffffffffffffffffff/003fffffffffffc0883001f00000000ff3fffffffffffffffffffffffff8/007fffffffffffc00f0801f00000001fe3ffffffffffffffffffffff97f0/003ffbffffffff800fc000f00000001fe3ffffffffffffffffffffff07e0/00ffd8ffffffff800fc000200000000ff38ffffffffffffffffffffe0c40/000f801fffffff800fc800000000001ff0ffffffffffffffffffffe61800/0001c00fffffffc00fcc00000000000de1fffffffffffffffffffc003000/00014007ffffffc007fe000000000800e8fffffffffffffffffffc007800/00034005ffffffd007fe000000000e02e3fffffffffffffffffff800f800/00040000fffffffc17fe000000000c06e3fffffffffffffffffff000f800/00000001bffffffe0fff00000000060103ffffffffffffffffffe000f000/000000007fffffff9fffc0000000330217ffffffffffffffffffe000e000/000000017fffffff9fffc0000000330bfffffffffffffffffffffc00e000/000000001fffffff9fffe0000000379ffffffffffffffffffffffd00c000/400000001fffffffdfffc0000000479ffffffffffffffffffffffd008000/000000000fffffffffffa0000000077ffffffffffffffffffffffd000000/000000000fffffffffe060000000007ffffffffffffffffffffffd000000/0000000007ffffffffd87000000001fffffffffffffffffffffffc000000/0000000007ffffffffb0f800000007fffffffffffffffffffffff8000000/0000000007fffffffff80800000001ffffffbfdffffffffffffff0000000/0000000007fffffffffc0000000001fffff27f1ffffffffffffff0000000/0000000007ffffffffec0000000001ff3ff27e3fffffffffffffe0000000/0000000007ffffffff880000000001f99fe03f3fffffffffffffc3800000/0000000007ffffffff80000000003fc18fc00f1ffffffffffffe07000000/0000000007ffffffff80000000003fc0e7e70f8ffffffffffffc04000000/0000000007fffffffe00000000003f02271fffdfffffffffff7c04000000/0000000007fffffffc00000000003f00037fff8ffffffffffe0806000000/0000000001fffffffc00000000003f00a33fff8ffffffffffe1c04000000/0000000001fffffff800000000000e0e021fffcfffffffffffcc0c000000/0000000001fffffff8000000000001fe0000ffffffffffffff0c1c000000/0000000000fffffff000000000000ffe0000ffffffffffffff00e0000000/00000000003fffffe000000000003fff0001ffffffffffffff0380000000/00000000003fffffc000000000003fffc781ffffffffffffff0100000000/000000000017ffffc000000000007ffff7ffffffffffffffff8000000000/000000000017ff904000000000007fffffffff3fffffffffff8000000000/00000000000bfe00400000000008fffffffdff3fffffffffff8000000000/000000000005fe00600000000001fffffffeff8bffffffffff0400000000/000000000004fe00000000000003fffffffe7fc4dffffffffe0000000000/0000000000027e00000000000003ffffffff7ffc07fffffffc8000000000/0000000000007e00e00000000007ffffffff3fff01fff7fff88000000000/0000000000003e0c080000000007ffffffffbffe01ffc7ff400000000000/0000800000003f0c018000000007ffffffff9ffe00ff83fe400000000000/0000000000001fb80b9000000007ffffffff8ffc007f01fe00c000000000/00000000000007f8000000000007ffffffffcff8007e01fe00c000000000/000000000000003f000000000007ffffffffcfe00078007f008000000000/000000000000001f000000000007fffffffff7800038007f80c000000000/0000000000000003000000000007fffffffffc000038002f800000000000/0000000000000001014000000003fffffffff8c000180007007000000000/0000000000000000837e00000001ffffffffffc0001c0002000000000000/00000000000000004fff00000001ffffffffff8000140020003000000000/00000000000000000fff80000000ffffffffff8000060010001000000000/00000000000000000ffff80000003e0fffffff0000000198070000000000/000000000000000007fffc0000000003ffffff00000000d80c0000000000/00000000000000000ffffc0000000001fffffc00000000683e0400000000/00000000000000001ffffc0000000003fffff800000000307ee400000000/00000000000000003fffff8000000003fffff000000000187c04a0000000/00000000000000003fffffc000000003ffffe0000000003c7d8098000000/00000000000000003ffffffc00000001ffffe0000000000e0c487f000000/00000000000000003fffffff00000000ffffe0000000000600000f800000/00000000000000001fffffff80000000ffffc0000000000300004fc00000/00000000000000001fffffff800000007fffc000000000003a200f600000/00000000000000000fffffff000000007fffc00000000000012000302000/00000000000000000ffffffe000000007fffe00000000000000000000000/000000000000000007fffffe000000007fffe000000000000001e1000000/000000000000000007fffffc00000000ffffe08000000000000be3000000/000000000000000003fffffc00000000ffffe1c000000000001fe3800000/000000000000000000fffffc00000000ffffc78000000000001ffb800000/0000000000000000007ffffc00000000ffff078000000000007fffc00000/0000000000000000007ffff8000000007ffe03800000000000ffffe00000/0004000000000000007ffff8000000007ffe07000000000007ffffe00000/0000000000000000007ffff0000000003fff0700000000000ffffff80000/0000000000000000007fff80000000003fff0700000000000ffffff80000/0000000000000000007fff00000000003ffc0200000000000ffffffc0000/0000000000000000007fff00000000003ffc0000000000000ffffffc0000/0000000000000000007fff00000000001ffc0000000000000ffffffc0000/000000000000000000fffe00000000001ff800000000000007fffffc0000/000000000000000000fffc00000000000ff000000000000007fffffc0000/000000000000000000fff800000000000fe000000000000007fcfffc0000/000000000000000000fff800000000000fc000000000000007e03ff80000/000000000000000000fff00000000000040000000000000006002ff80000/000000000000000000ffc000000000000000000000000000000017f00000/000000000000000001ffc000000000000000000000000000000007f00008/000000000000000001ffc000000000000000000000000000000003400006/000000000000000001fe000000000000000000000000000000000000000c/000000000000000001fc0000000000000000000000000000000000000004/000000000000000001f80000000000000000000000000000000000600010/000000000000000001fc0000000000000000000000000000000000600030/200000000000000001f00000000000000000000000000000000000000060/000000000000000003f000000000000000000000000000000000000000c0/000000000000000003e000000000000000000000000000000000000001c0/000000000000000001e00000000000000000000000000000000000000000/000000000000000003f00000000000000000000000000000000000000000/000000000000000003e00000000000000000000000000000000000000000/000000000000000001e00000000000000000000000000000000000000000/000000000000000003c00000000000000000000000000000000000000000/000000000000000001c08000000000000000000000000000000000000000/000000000000000000800000000000000000000000000000000000000000/000000000000000001a00000000000000000000000000000000000000000/000000000000000000f00000000000000000000000000000000000000000/000000000000000000000000000000000000000000000000000000000000";
/** The same grid, cropped to the area each zone covers. */
const ZONES: Record<Exclude<ResidencyZone, "world" | "in">, { row: number; col: number; mask: string }> = {
  eu: { row: 6, col: 104, mask: "0020000000/00000000f0/00000002e0/0000000ff8/0000002fe0/0000003fe0/0000003ff0/0000003ff0/0000007fe0/0400007ff0/fe0000fe70/fe0000fcf0/3c0001fcf0/300001f9f0/000003f3f8/00000ff3f8/00001fe3f0/00001fe3e0/00000ff380/00001ff0e0/00000de1c0/000000e8c0/000002e3c0/000006e3e0/00000103c0/0020021180/00300bff00/00301fff00/00401fff00/00007fff00/00007ffe00/0001fffe00/0007ffff40/0001f1ffe0/0001fffbe0/0001ff03f0/0001f981e0/003fc181c0/003fc0e1c0/003f022300/003f000340/003f00a300/000e000200/0000000000/0000000000/0000000000/0000000000/0000000000/0000000000/0800000000" },
  us: { row: 6, col: 0, mask: "0001000000000000000/0007c00000000000000/000ffe0000000000000/001fffc000000000000/001fffc000000000000/007fffc000000000000/003fffc000000000000/001fffc000000000000/000fffc000000000000/002fffc000000000000/00ffffc000000000000/007fffc000000000000/0007ffc000000000000/0407ffc000000000000/003fffc000000000000/003fffc000000000000/007fffc000000000000/003ffbc000000000000/00ffd8e000000000000/000f801400000000000/0001c00e00000000000/0001400600000000000/0003400500000000000/0004000080000000000/0000000180000000000/0000000000000000000/0000000000000000000/0000000000000000000/4000000000000000000/0000000000000000000/0000000000000000000/0000000003ffff80000/0000000007fffffc000/0000000007fffffe006/0000000007ffffff006/0000000007ffffff83e/0000000007ffffff878/0000000007ffffff9f8/0000000007ffffffff8/0000000007fffffffe0/0000000007fffffffc0/0000000001fffffffc0/0000000001fffffff80/0000000001fffffff80/0000000000fffffff00/00000000003fffffe00/000000000007ffffc00/0000000000003fffc00/0000000000000790400/0000000000000600400/0000000000000200600/0000000000000000000/0000000000000000000/0000000000000000000/0000000000000000000/0000800000000000000" },
};
/**
 * India on a grid twice as fine, with its neighbours: row and col are in fine dots.
 * Its outline follows India's official borders (Natural Earth's India edition),
 * with a dot or more for each island group.
 */
const INDIA = {
  row: 94,
  col: 312,
  cols: 68,
  land: "fffffffffffffffff/fffffffffffffffff/fffffffffffffffff/ffffff87fffffffff/ffffff83fffffffff/ffffffc01ffffffff/ffffffc01ffffffff/ffffffc03ffffffff/ffffffc07ffffffff/ffffffe03ffffffff/fffffff07ffffffff/ffffffe07ffffffff/ffffffe03ffffffff/ffffffc00ffffffff/ffffffc01ffffffff/ffffff801ffffcfff/ffffff000ffff0fff/fffffa0003ffc07ff/effff800007be0fff/0ffffc00000001fff/27fffc00000301fff/60007e000003e3fff/70003e000003e3fff/fc0000000003c7fff/fe0000000003effff/ff0000000001effff/fe00000000003ffff/fc00000000001ffff/f800000000000ffff/f8000000000007fff/f0000000000003fff/e0000000000003fff/c0000000000003fff/00000000000003bff/000000000000033ff/000000000000003ff/000000000000001ff/000000000000001ff/0000000000000019f/0000000000000018f/00000000000000087/00000000000000183/00000000000000000/00000000100000100/00000000100000180/000000003800000c0/00000000380000040/00000000180000030/00000000000001038/00000000000001e3c/00000000000000e3c/0000000000000079c/000000000000003cc/000000000000001f6",
  zone: "00000000000000000/00000000000000000/00000000000000000/00000078000000000/0000007c000000000/0000003fe00000000/0000003fe00000000/0000003fc00000000/0000003f800000000/0000001fc00000000/0000000f800000000/0000001f800000000/0000001fc00000000/0000003ff00000000/0000003fe00000000/0000007fe00003000/000000fff0000f000/000005fffc003f800/000007ffff841f000/000003fffffffe000/000003fffffcfe000/000001fffffc1c000/000001fffffc1c000/00001ffffffc38000/00000bfffffc10000/00000f7ffffe10000/0000077ffff800000/0000027ffff000000/0000007fffe000000/0000007fffc000000/0000007fff8000000/0000007fff0000000/0000003ffc0000000/0000003ffc0000000/0000003ff00000000/0000001fe00000000/0000001fe00000000/0000000fe00010000/0000000fe00010000/0000000fe00010000/00000007c00010000/00000047c00000000/00000023c00000000/00000003800000000/00000043000008000/00000000000000000/00000000000004000/00000000000000000/00000000000000000/00000000000000000/00000000000000000/00000000000000000/00000000000000000/00000000000000000",
};

const VIEWS: Record<ResidencyZone, [number, number, number, number]> = {
  eu: [-25, 35.5, 41, 62.5],
  us: [-128, 23, -64, 50],
  in: [58, 4, 104, 38],
  world: [-170, -56, 180, 73],
};
const STEP = 1.5;
const TOP = 112.5;
const mercator = (lat: number) => (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
/** Longitude and latitude to grid units. */
const toGrid = (lon: number, lat: number) => ({ x: (lon + 180) / STEP, y: (TOP - mercator(lat)) / STEP });

const LAND_ROWS = LAND.split("/");
const ZONE_ROWS = Object.fromEntries(Object.entries(ZONES).map(([k, z]) => [k, { ...z, rows: z.mask.split("/") }]));
const INDIA_ROWS = { land: INDIA.land.split("/"), zone: INDIA.zone.split("/") };
const bit = (row: string | undefined, col: number) => !!row && col >= 0 && col >> 2 < row.length && ((parseInt(row[col >> 2], 16) >> (3 - (col & 3))) & 1) === 1;

/** Two paths of zero-length strokes (round caps make the dots): land, and land inside the zone. */
function dots(zone: ResidencyZone, x0: number, y0: number, w: number, h: number) {
  const inside = ZONE_ROWS[zone];
  const fine = zone === "in";
  const inFine = (r: number, c: number) => fine && r * 2 >= INDIA.row && r * 2 < INDIA.row + INDIA_ROWS.land.length && c * 2 >= INDIA.col && c * 2 < INDIA.col + INDIA.cols;
  let land = "";
  let tinted = "";
  for (let r = Math.max(0, Math.floor(y0)); r < Math.min(LAND_ROWS.length, y0 + h); r++)
    for (let c = Math.max(0, Math.floor(x0)); c < Math.min(240, x0 + w); c++) {
      if (inFine(r, c)) continue;
      const dot = `M${c + 0.5} ${r + 0.5}h0`;
      if (inside && bit(inside.rows[r - inside.row], c - inside.col)) tinted += dot;
      else if (bit(LAND_ROWS[r], c)) land += dot;
    }
  let fineLand = "";
  let fineTinted = "";
  if (fine)
    INDIA_ROWS.land.forEach((row, r) => {
      for (let c = 0; c < INDIA.cols; c++) {
        const dot = `M${INDIA.col + c + 0.5} ${INDIA.row + r + 0.5}h0`;
        if (bit(INDIA_ROWS.zone[r], c)) fineTinted += dot;
        else if (bit(row, c)) fineLand += dot;
      }
    });
  return { land, tinted, fineLand, fineTinted };
}

export function ResidencyMap({
  zone,
  zoneLabel,
  sites,
  data,
  title = "Where your data lives",
  bounds,
  defaultDataId,
  onSelect,
  variant = "map",
  size = "md",
  status = "ready",
  tokens,
  className,
}: ResidencyMapProps) {
  const [dataId, setDataId] = useState<string | null>(defaultDataId ?? null);
  const [siteId, setSiteId] = useState<string | null>(null);

  const root = {
    className: className ? `fdzm ${className}` : "fdzm",
    "data-variant": variant,
    "data-size": size,
    "data-status": status,
    style: residencyMapTokensToStyle(resolveResidencyMapTokens(size, tokens)),
  };

  if (status === "loading") {
    return (
      <div {...root} aria-busy="true" aria-label={title}>
        <div className="fdzm-skeleton">
          {variant !== "ledger" && <span data-map />}
          {variant !== "mini" && [0, 1, 2, 3].map((i) => <span key={i} />)}
        </div>
      </div>
    );
  }

  const siteOf = (id?: string) => sites.find((s) => s.id === id);
  const picked = data.find((d) => d.id === dataId);
  const site = siteOf(siteId ?? undefined);
  const holds = (d: ResidencyData, id: string) => d.home === id || d.copy === id;
  const closed = sites.filter((s) => !s.open);
  // Data whose home or backup sits somewhere closed.
  const strays = data.filter((d) => [d.home, d.copy].some((id) => id && siteOf(id)?.open === false));

  const pickData = (id: string) => {
    const next = dataId === id ? null : id;
    setDataId(next);
    setSiteId(null);
    onSelect?.({ dataId: next, siteId: null });
  };
  const pickSite = (id: string) => {
    const next = siteId === id ? null : id;
    setSiteId(next);
    setDataId(null);
    onSelect?.({ dataId: null, siteId: next });
  };

  const say = (s: ResidencySite) => {
    if (!s.open) return `Closed. Nothing is stored in ${s.name} or sent there${s.blocked ? `; ${s.blocked} ${s.blocked === 1 ? "attempt" : "attempts"} stopped this month` : ""}.`;
    const here = data.filter((d) => d.home === s.id).length;
    const copies = data.filter((d) => d.copy === s.id).length;
    const parts = [here && `${here} ${here === 1 ? "kind" : "kinds"} of data`, copies && `${copies} ${copies === 1 ? "backup" : "backups"}`].filter(Boolean);
    return `${s.operator}. ${parts.length ? `Holds ${parts.join(" and ")}.` : "Open, nothing stored yet."}`;
  };
  const line = site
    ? { head: site.name, text: say(site) }
    : picked
      ? { head: picked.label, text: `Stored in ${siteOf(picked.home)?.name ?? picked.home}${picked.copy ? `, backed up in ${siteOf(picked.copy)?.name ?? picked.copy}` : ", no backup"}. Kept: ${picked.kept.toLowerCase()}.` }
      : null;

  const [west, south, east, north] = bounds ?? VIEWS[zone];
  const a = toGrid(west, north);
  const b = toGrid(east, south);
  const w = b.x - a.x;
  const h = b.y - a.y;
  const at = (s: ResidencySite) => {
    const p = toGrid(s.lon, s.lat);
    return { left: ((p.x - a.x) / w) * 100, top: ((p.y - a.y) / h) * 100, ...p };
  };
  const inView = (s: ResidencySite) => {
    const p = at(s);
    return p.left > 0 && p.left < 100 && p.top > 0 && p.top < 100;
  };
  const isOn = (s: ResidencySite) => (picked ? holds(picked, s.id) : siteId ? s.id === siteId : true);

  const map = () => {
    const { land, tinted, fineLand, fineTinted } = dots(zone, a.x, a.y, w, h);
    const from = picked && siteOf(picked.home);
    const to = picked?.copy ? siteOf(picked.copy) : undefined;
    let arc = "";
    if (from && to && from !== to) {
      const p = at(from);
      const q = at(to);
      const lift = Math.hypot(q.x - p.x, q.y - p.y) * 0.28;
      arc = `M${p.x} ${p.y}Q${(p.x + q.x) / 2 + (q.y - p.y) * 0.2} ${(p.y + q.y) / 2 - lift} ${q.x} ${q.y}`;
    }
    return (
      <div className="fdzm-map" style={{ aspectRatio: `${w} / ${h}` }}>
        <svg viewBox={`${a.x} ${a.y} ${w} ${h}`} aria-hidden>
          <path className="fdzm-land" d={land} />
          <path className="fdzm-zone" d={tinted} />
          {fineTinted && (
            <g transform="scale(0.5)">
              <path className="fdzm-land" d={fineLand} />
              <path className="fdzm-zone" d={fineTinted} />
            </g>
          )}
          {arc && <path className="fdzm-arc" d={arc} />}
        </svg>
        {sites.filter(inView).map((s) => {
          const p = at(s);
          return (
            <button
              key={s.id}
              type="button"
              className="fdzm-pin"
              data-side={s.labelSide ?? "right"}
              data-closed={!s.open || undefined}
              data-dim={!isOn(s) || undefined}
              data-role={picked ? (picked.home === s.id ? "home" : picked.copy === s.id ? "copy" : undefined) : undefined}
              aria-pressed={siteId === s.id}
              aria-label={`${s.name}, ${s.open ? s.operator : "closed"}`}
              style={{ left: `${p.left}%`, top: `${p.top}%` }}
              onClick={() => pickSite(s.id)}
            >
              <i aria-hidden />
              <span aria-hidden>{s.name}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const summary = strays.length ? `${strays.length} ${strays.length === 1 ? "kind" : "kinds"} of data outside ${zoneLabel}` : `Everything stays in ${zoneLabel}`;

  return (
    <section {...root} aria-label={title}>
      {variant !== "mini" && (
        <header className="fdzm-head">
          <h3>{title}</h3>
          <p data-stray={strays.length > 0 || undefined}>{summary}</p>
        </header>
      )}
      <div className="fdzm-body">
        {variant !== "ledger" && (
          <div className="fdzm-stage">
            {map()}
            <p className="fdzm-line" role="status">
              {line ? (
                <>
                  <strong>{line.head}</strong> {line.text}
                </>
              ) : variant === "mini" ? (
                <strong>{summary}</strong>
              ) : (
                "Pick a place, or a kind of data, to see where it goes."
              )}
            </p>
          </div>
        )}
        {variant !== "mini" && (
          <div className="fdzm-side">
            {variant === "ledger" && (
              <div className="fdzm-cols" aria-hidden>
                <span>Data</span>
                <span>Lives in</span>
                <span>Backup</span>
                <span>Kept</span>
              </div>
            )}
            <ul className="fdzm-data">
              {data.map((d) => {
                const home = siteOf(d.home);
                const copy = siteOf(d.copy);
                const place = (s?: ResidencySite) => (s ? <span data-closed={!s.open || undefined}>{s.name}</span> : <span>None</span>);
                return (
                  <li key={d.id}>
                    <button type="button" aria-pressed={dataId === d.id} data-dim={(siteId && !holds(d, siteId)) || undefined} onClick={() => pickData(d.id)}>
                      <strong>{d.label}</strong>
                      {variant === "ledger" ? (
                        <>
                          {place(home)}
                          {place(copy)}
                          <span>{d.kept}</span>
                        </>
                      ) : (
                        <>
                          <span className="fdzm-kept">{d.kept}</span>
                          <span className="fdzm-route">
                            {place(home)}
                            {copy && (
                              <>
                                {", backup in "}
                                {place(copy)}
                              </>
                            )}
                          </span>
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            {closed.length > 0 && (
              <div className="fdzm-closed">
                <span>
                  <Ban aria-hidden />
                  Closed
                </span>
                {closed.map((s) => (
                  <button key={s.id} type="button" aria-pressed={siteId === s.id} onClick={() => pickSite(s.id)}>
                    {s.name}
                  </button>
                ))}
              </div>
            )}
            {variant === "ledger" && site && (
              <p className="fdzm-line" role="status">
                <Server aria-hidden />
                <span>
                  <strong>{site.name}</strong> {say(site)}
                </span>
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
