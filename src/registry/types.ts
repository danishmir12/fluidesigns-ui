import type { ComponentType, ReactNode } from "react";

export type ConfigValue = string | number | boolean | null;
export type Config = Record<string, ConfigValue>;

interface ControlBase<C extends Config> {
  key: keyof C & string;
  label: string;
  hint?: string;
  /** Only show this control when the predicate returns true. */
  when?: (config: C) => boolean;
}

export type Option = { label: string; value: string };

export type ControlDef<C extends Config = Config> =
  | (ControlBase<C> & { type: "segmented"; options: Option[] })
  | (ControlBase<C> & { type: "select"; options: Option[] })
  | (ControlBase<C> & { type: "slider"; min: number; max: number; step?: number; unit?: string })
  | (ControlBase<C> & { type: "toggle" })
  | (ControlBase<C> & { type: "color"; swatches?: string[] })
  | (ControlBase<C> & { type: "axis"; axis: "variants" | "sizes" | "states" });

export interface ControlGroup<C extends Config = Config> {
  title: string;
  controls: ControlDef<C>[];
}

export interface AxisOption {
  value: string;
  label: string;
  description?: string;
  /** Group id (see AxisDef.groups). */
  group?: string;
}

export interface AxisGroup {
  id: string;
  label: string;
  /** "multi": options in the group combine. "single": one at a time. */
  mode: "single" | "multi";
  /** Picking an option here clears every other group. */
  exclusive?: boolean;
  hint?: string;
}

/**
 * One axis of the variant system (variants, sizes or states).
 * Single-select axes store the option value. Multi-select axes store a
 * comma-separated list of values; "" means the default (nothing extra).
 */
export interface AxisDef<C extends Config = Config> {
  key: keyof C & string;
  label: string;
  mode: "single" | "multi";
  options: AxisOption[];
  groups?: AxisGroup[];
  /** Pairs that can't be combined: picking one removes the other. */
  conflicts?: [string, string][];
  /** Label shown when nothing is selected on a multi-select axis. */
  emptyLabel?: string;
  hint?: string;
}

export interface CodeFile {
  filename: string;
  language: "tsx" | "ts" | "css" | "html" | "bash";
  code: string;
}

export interface CodeTab {
  id: "react" | "next" | "html" | "css" | "tailwind" | "typescript";
  label: string;
  note?: string;
  files: CodeFile[];
}

export interface PropDoc {
  name: string;
  type: string;
  default?: string;
  description: string;
}

/** Finds the element a demo step acts on. Searched inside the preview stage first, then the whole document (menus render in portals). */
export type DemoTarget = string | ((root: HTMLElement) => Element | null | undefined);

/**
 * One step of a scripted preview demo (see the Previews page).
 * The cursor moves to `target`, then the action runs on the real component.
 */
export type DemoStep<C extends Config = Config> = { label: string; hold?: number } & (
  | { action: "click"; target: DemoTarget }
  /** Pointer-down only: opens Radix menu triggers, which ignore plain clicks. */
  | { action: "press"; target: DemoTarget }
  | { action: "type"; target: DemoTarget; text: string }
  | { action: "move"; target: DemoTarget }
  /** Changes the preview's configuration (variant, size, state, tokens…). */
  | { action: "config"; patch: Partial<C> }
  | { action: "wait" }
);

export interface DemoScript<C extends Config = Config> {
  /** Starting configuration, on top of the component defaults. */
  config?: Partial<C>;
  steps: DemoStep<C>[];
}

/**
 * A short, single-story interaction shown under the main demo on the Previews
 * page. "auto" clips loop while on screen; "hover" clips play while the pointer
 * is over them and reset when it leaves.
 */
export interface DemoClip<C extends Config = Config> extends DemoScript<C> {
  id: string;
  title: string;
  description?: string;
  trigger: "auto" | "hover";
}

export interface ComponentDefinition<C extends Config = Config> {
  slug: string;
  name: string;
  description: string;
  axes: { variants: AxisDef<C>; sizes: AxisDef<C>; states: AxisDef<C> };
  defaults: C;
  /** Called when a control changes; return extra patches (e.g. size presets). */
  onChange?: (key: keyof C & string, value: ConfigValue, next: C) => Partial<C>;
  controls: ControlGroup<C>[];
  /**
   * Live preview. When `infoSlot` is given, the preview renders only the
   * component in place and portals hints, logs and helper buttons into the slot
   * (which the host places outside the preview card). `topSlot` sits above the
   * card, for switches that pick what the preview shows (e.g. video or call).
   */
  Preview: ComponentType<{ config: C; setConfig: (patch: Partial<C>) => void; infoSlot?: HTMLElement | null; topSlot?: HTMLElement | null }>;
  getCode: (config: C) => CodeTab[];
  install: { dependencies: string[]; files: string[]; notes?: string[] };
  props: PropDoc[];
  guidelines: { use: string[]; avoid: string[]; accessibility: string[] };
  features?: { title: string; items: string[] }[];
  footnote?: ReactNode;
  /** "padded": the component sits inset in its preview card. "flush": it fills the card (e.g. a modal with its own backdrop). */
  previewLayout?: "padded" | "flush";
  /** Scripted interactions played on the Previews page. */
  demo?: DemoScript<C>;
  /** false: the main preview waits for Play instead of starting when scrolled into view. */
  autoplay?: boolean;
  /** Short interaction clips shown under the main demo on the Previews page. */
  clips?: DemoClip<C>[];
}
