/** Helpers for turning playground configuration into source code. */

export type PropValue = string | number | boolean | null | undefined | { raw: string };

export const raw = (code: string) => ({ raw: code });

function literal(v: unknown): string {
  if (typeof v === "string") return JSON.stringify(v);
  if (typeof v === "number" || typeof v === "boolean" || v === null) return String(v);
  return JSON.stringify(v);
}

/** Serialise a props record into JSX attributes, one per line. */
export function jsxProps(props: Record<string, PropValue>, indent = "      "): string {
  const lines: string[] = [];
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (value === true) lines.push(`${indent}${key}`);
    else if (typeof value === "string") lines.push(`${indent}${key}=${JSON.stringify(value)}`);
    else if (value && typeof value === "object" && "raw" in value) lines.push(`${indent}${key}={${value.raw}}`);
    else lines.push(`${indent}${key}={${literal(value)}}`);
  }
  return lines.join("\n");
}

/** Object literal for a token override record. Returns null when empty. */
export function objectLiteral(obj: Record<string, unknown>, indent = "        "): string | null {
  const entries = Object.entries(obj);
  if (!entries.length) return null;
  const close = indent.slice(2);
  return `{\n${entries.map(([k, v]) => `${indent}${k}: ${literal(v)},`).join("\n")}\n${close}}`;
}

/** Keys whose value differs from the baseline. */
export function diff<T extends object>(value: T, baseline: T, keys: (keyof T)[]): Partial<T> {
  const out: Partial<T> = {};
  for (const k of keys) {
    if (value[k] !== baseline[k]) out[k] = value[k];
  }
  return out;
}

export function cssBlock(selector: string, vars: Record<string, string | number>): string {
  const body = Object.entries(vars)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n");
  return `${selector} {\n${body}\n}`;
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
