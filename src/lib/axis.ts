import type { AxisDef } from "@/registry/types";

/** Selected values of an axis (multi-select axes store a comma-separated list). */
export function axisValues(axis: AxisDef, value: unknown): string[] {
  const raw = String(value ?? "");
  if (axis.mode === "single") return raw ? [raw] : [];
  const parts = raw.split(",").filter(Boolean);
  return axis.options.map((o) => o.value).filter((v) => parts.includes(v));
}

/** True when `value` (a stored axis value) includes `option`. */
export function hasValue(value: string, option: string): boolean {
  return value.split(",").includes(option);
}

/** Toggle an option on a multi-select axis, applying group and conflict rules. */
export function toggleAxisValue(axis: AxisDef, current: unknown, option: string): string {
  if (axis.mode === "single") return option;
  const selected = new Set(axisValues(axis, current));
  const opt = axis.options.find((o) => o.value === option);
  if (!opt) return [...selected].join(",");
  const group = axis.groups?.find((g) => g.id === opt.group);
  const groupOf = (v: string) => axis.groups?.find((g) => g.id === axis.options.find((o) => o.value === v)?.group);

  if (selected.has(option)) {
    selected.delete(option);
  } else {
    if (group?.mode === "single") {
      for (const o of axis.options) if (o.group === group.id) selected.delete(o.value);
    }
    if (group?.exclusive) {
      for (const v of [...selected]) if (groupOf(v)?.id !== group.id) selected.delete(v);
    } else {
      for (const v of [...selected]) if (groupOf(v)?.exclusive) selected.delete(v);
    }
    for (const [a, b] of axis.conflicts ?? []) {
      if (option === a) selected.delete(b);
      if (option === b) selected.delete(a);
    }
    selected.add(option);
  }
  return axis.options.map((o) => o.value).filter((v) => selected.has(v)).join(",");
}

/** Human-readable summary, e.g. "Bordered + Striped". */
export function axisLabel(axis: AxisDef, value: unknown): string {
  const vals = axisValues(axis, value);
  if (!vals.length) return axis.emptyLabel ?? "Default";
  const labels = vals.map((v) => axis.options.find((o) => o.value === v)?.label ?? v);
  return labels.length > 2 ? `${labels.slice(0, 2).join(" + ")} +${labels.length - 2}` : labels.join(" + ");
}

/** Accept legacy / hand-edited values: drop unknown options. */
export function sanitizeAxisValue(axis: AxisDef, value: unknown): string {
  if (axis.mode === "single") {
    return axis.options.some((o) => o.value === value) ? String(value) : axis.options[0].value;
  }
  return axisValues(axis, value).join(",");
}
