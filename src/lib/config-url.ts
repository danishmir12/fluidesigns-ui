import type { Config } from "@/registry/types";

/** Encodes the values that differ from the defaults for a shareable ?config= URL. */
export function encodeConfig(config: Config, defaults: Config): string {
  const d: Config = {};
  for (const k of Object.keys(config))
    if (config[k] !== defaults[k]) d[k] = config[k];
  if (!Object.keys(d).length) return "";
  return btoa(unescape(encodeURIComponent(JSON.stringify(d))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function decodeConfig(s: string, defaults: Config): Config | null {
  try {
    const json = decodeURIComponent(
      escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))),
    );
    const parsed = JSON.parse(json) as Config;
    const out: Config = { ...defaults };
    for (const k of Object.keys(parsed))
      if (k in defaults && typeof parsed[k] === typeof defaults[k])
        out[k] = parsed[k];
    return out;
  } catch {
    return null;
  }
}
