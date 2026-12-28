"use client";

/**
 * Builds a playground definition for one component of a screen kit (e.g. the
 * Annotation review kit). Every kit component shares the same shape: a token
 * table resolved per size, a variant table, a list of system states, a few
 * content toggles, and a usage snippet. This keeps each definition.tsx down to
 * the parts that are specific to the component.
 */
import { createPortal } from "react-dom";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import type { AxisOption, CodeTab, ComponentDefinition, Config, ControlDef, ControlGroup, DemoClip, DemoScript, PropDoc } from "@/registry/types";
import { diff, jsxProps, objectLiteral, raw, type PropValue } from "@/lib/codegen";
import { buildSimpleCode, themeSheet } from "@/lib/atom-codegen";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnyConfig = Record<string, any>;

export interface KitPreviewProps {
  config: AnyConfig;
  setConfig: (patch: AnyConfig) => void;
  /** Token overrides against the size preset; pass straight to `tokens`. */
  tokens: Record<string, unknown>;
  /** The picked state, or the component's ready value when none is picked. */
  status: string;
  /** Renders text under the preview card (hints, event log). */
  info: (node: ReactNode) => ReactNode;
  /** Renders controls above the preview card, outside the stage. */
  top: (node: ReactNode) => ReactNode;
}

export interface KitUsage {
  /** Statements placed above the component (sample data). */
  data?: string;
  /** Hooks inside the example component. */
  hooks?: string;
  /** Extra import lines, e.g. `import { useState } from "react";`. */
  imports?: string;
  /** Type names to import from the component's types.ts. */
  types?: string[];
  props: Record<string, PropValue>;
  /** Optional wrapper, e.g. a sized div. `{children}` is replaced with the component. */
  wrap?: string;
}

export interface KitSpec<T extends object> {
  slug: string;
  name: string;
  description: string;
  /** File/folder name, e.g. "label-timeline". */
  file: string;
  /** Component export name, e.g. "LabelTimeline". */
  component: string;
  /** Root class, e.g. ".fdlt". */
  selector: string;
  resolve: (size: any, overrides?: Partial<T>) => T;
  toStyle: (t: Partial<T>) => CSSProperties;
  baseTokens: T;
  sizes: Record<string, Partial<T>>;
  sizeOptions?: AxisOption[];
  variants: Record<string, { label: string; description: string }>;
  defaultVariant: string;
  states: AxisOption[];
  /** Label for "no state picked". */
  readyLabel: string;
  /** Value passed as status when no state is picked. */
  readyValue?: string;
  /** Prop the state maps to. Default "status". */
  stateProp?: string;
  /** Maps a picked state to the prop value; states that only change sample data map to the ready value. */
  stateToProp?: (state: string) => string;
  /** Extra (non-token) config with defaults. */
  options: AnyConfig;
  contentControls: ControlDef<Config>[];
  tokenControls: ControlGroup<Config>[];
  Preview: ComponentType<KitPreviewProps>;
  usage: (c: AnyConfig, tokens: string | null, status: string) => KitUsage;
  dependencies?: string[];
  reactNote?: string;
  installNotes?: string[];
  props: PropDoc[];
  guidelines: ComponentDefinition["guidelines"];
  features?: ComponentDefinition["features"];
  demo?: DemoScript<Config>;
  clips?: DemoClip<Config>[];
}

export const DEFAULT_SIZE_OPTIONS: AxisOption[] = [
  { value: "sm", label: "Compact", description: "Dense panels" },
  { value: "md", label: "Default", description: "Everyday review" },
  { value: "lg", label: "Roomy", description: "Large screens, demos" },
];

export function kitDefinition<T extends object>(spec: KitSpec<T>): ComponentDefinition<Config> {
  const tokenKeys = Object.keys(spec.baseTokens) as (keyof T)[];
  const defaults: AnyConfig = { variant: spec.defaultVariant, size: "md", state: "", ...spec.options, ...spec.resolve("md") };
  const tokensOf = (c: AnyConfig) => Object.fromEntries(tokenKeys.map((k) => [k, c[k as string]])) as T;
  const overrides = (c: AnyConfig) => diff(tokensOf(c), spec.resolve(c.size), tokenKeys) as Record<string, unknown>;
  const ready = spec.readyValue ?? "ready";
  const statusOf = (c: AnyConfig) => (c.state as string) || ready;
  const stateProp = spec.stateProp ?? "status";
  const libFiles = [`${spec.file}/${spec.file}.tsx`, `${spec.file}/types.ts`, `${spec.file}/${spec.file}.css`];
  const deps = spec.dependencies ?? ["lucide-react"];

  function Preview({ config, setConfig, infoSlot, topSlot }: { config: AnyConfig; setConfig: (p: AnyConfig) => void; infoSlot?: HTMLElement | null; topSlot?: HTMLElement | null }) {
    const Inner = spec.Preview;
    return (
      <Inner
        config={config}
        setConfig={setConfig}
        tokens={overrides(config)}
        status={statusOf(config)}
        info={(node) => (infoSlot ? createPortal(<div className="flex flex-col gap-1 text-[12.5px] text-subtle" aria-live="polite">{node}</div>, infoSlot) : null)}
        top={(node) => (topSlot ? createPortal(node, topSlot) : null)}
      />
    );
  }

  function getCode(c: AnyConfig): CodeTab[] {
    const tok = objectLiteral(overrides(c), "    ");
    const status = statusOf(c);
    const u = spec.usage(c, tok, status);
    const propStatus = spec.stateToProp ? spec.stateToProp(status) : status;
    const props: Record<string, PropValue> = {
      ...u.props,
      variant: c.variant !== spec.defaultVariant ? c.variant : undefined,
      size: c.size !== "md" ? c.size : undefined,
      [stateProp]: propStatus !== ready ? propStatus : undefined,
      tokens: tok ? raw(tok) : undefined,
    };
    const element = `<${spec.component}\n${jsxProps(props, "  ")}\n/>`;
    const jsx = u.wrap ? u.wrap.replace("{children}", element.split("\n").join("\n  ")) : element;
    const typeImport = u.types?.length ? `\nimport type { ${u.types.join(", ")} } from "{lib}/${spec.file}/types";` : "";
    const tabs = buildSimpleCode({
      file: `${spec.file}-example`,
      component: `${spec.component}Example`,
      libFiles,
      imports: `${u.imports ? `${u.imports}\n` : ""}import { ${spec.component} } from "{lib}/${spec.file}/${spec.file}";${typeImport}${u.data ? `\n\n${u.data}` : ""}`,
      hooks: u.hooks,
      jsx,
      html: "",
      theme: themeSheet(spec.name, spec.selector, spec.toStyle(tokensOf(c)) as Record<string, string>),
      tailwind: "",
      typed: `import type { ${spec.component}Props, ${spec.component}Tokens } from "{lib}/${spec.file}/types";

/** ${spec.name} configuration generated from the Fluidesigns playground. */
export const ${camel(spec.component)}Tokens: Partial<${spec.component}Tokens> = ${objectLiteral(overrides(c), "  ") ?? "{}"};

export const ${camel(spec.component)}Config = {
  variant: ${JSON.stringify(c.variant)},
  size: ${JSON.stringify(c.size)},
  ${stateProp}: ${JSON.stringify(propStatus)},
  tokens: ${camel(spec.component)}Tokens,
} satisfies Partial<${spec.component}Props>;
`,
      dependencies: deps,
      reactNote: spec.reactNote,
    });
    // Interactive components: only the React, Next.js, CSS and TypeScript exports are tested.
    return tabs.filter((t) => t.id !== "html" && t.id !== "tailwind");
  }

  return {
    slug: spec.slug,
    name: spec.name,
    description: spec.description,
    defaults: defaults as Config,
    previewLayout: "padded",
    axes: {
      variants: {
        key: "variant",
        label: "Variant",
        mode: "single",
        options: Object.entries(spec.variants).map(([value, v]) => ({ value, ...v })),
      },
      sizes: { key: "size", label: "Size", mode: "single", options: spec.sizeOptions ?? DEFAULT_SIZE_OPTIONS },
      states: {
        key: "state",
        label: "State",
        mode: "multi",
        emptyLabel: spec.readyLabel,
        groups: [{ id: "system", label: "System", mode: "single" }],
        options: spec.states.map((o) => ({ group: "system", ...o })),
      },
    },
    onChange: (key, value) => (key === "size" ? (spec.sizes[value as string] as Partial<Config>) : {}),
    controls: [
      {
        title: "Configuration",
        controls: [
          { type: "axis", axis: "variants", key: "variant", label: "Variant" },
          { type: "axis", axis: "sizes", key: "size", label: "Size" },
          { type: "axis", axis: "states", key: "state", label: "State" },
        ],
      },
      ...(spec.contentControls.length ? [{ title: "Content", controls: spec.contentControls }] : []),
      ...spec.tokenControls,
    ],
    Preview: Preview as ComponentDefinition<Config>["Preview"],
    getCode: getCode as ComponentDefinition<Config>["getCode"],
    install: {
      dependencies: deps,
      files: libFiles,
      notes: [
        `Self-contained: React${deps.length ? ` and ${deps.join(", ")}` : ""} only. Keep the three files side by side.`,
        "Exports are offered for React, Next.js, CSS and TypeScript. There is no static HTML or Tailwind version, because the component needs its interactions.",
        ...(spec.installNotes ?? []),
      ],
    },
    props: spec.props,
    guidelines: spec.guidelines,
    features: spec.features,
    demo: spec.demo,
    // Kit components never move by themselves: the preview plays on Play only.
    autoplay: false,
    clips: spec.clips,
  };
}

const camel = (s: string) => s[0].toLowerCase() + s.slice(1);

/** JSON for sample data in generated code. */
export const ts = (v: unknown) => JSON.stringify(v, null, 2);

/** Common colour swatches for the library's light theme. */
export const SWATCH = {
  accent: ["#3450d8", "#1c1c1e", "#0f766e", "#7048c8"],
  background: ["#ffffff", "#fcfcfc", "#fbfaf7"],
  surface: ["#f7f7f7", "#f5f7fd", "#f6f4ef"],
  border: ["#ebebeb", "#e2e6f3", "#ebe7de"],
  text: ["#1c1c1e", "#161d38"],
  muted: ["#6e6e73", "#646b82"],
};
