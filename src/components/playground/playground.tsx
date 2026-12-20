"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronDown,
  Link2,
  RotateCcw,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { COMPONENTS } from "@/registry/components";
import type {
  ComponentDefinition,
  Config,
  ConfigValue,
} from "@/registry/types";
import { sanitizeAxisValue } from "@/lib/axis";
import { AxisDropdown } from "./axis-dropdown";
import { cn } from "@/lib/cn";
import { Control } from "./controls";
import { CodePanel, copyText } from "./code-panel";
import { decodeConfig, encodeConfig } from "@/lib/config-url";
import { CodeBlock } from "./code-block";
import { PreviewCard } from "./preview-card";
import { WipTag, componentTag } from "@/components/shell/wip-tag";

/* ------------------------------ URL persistence ----------------------------- */

/* --------------------------------- Pieces ---------------------------------- */

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
          {title}
        </h2>
        {description && (
          <p className="hidden text-[12.5px] text-subtle sm:block">
            {description}
          </p>
        )}
      </div>
      {children}
    </section>
  );
}

function ControlGroupView<C extends Config>({
  title,
  children,
  defaultOpen = true,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  config?: C;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-line last:border-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex h-10 w-full items-center justify-between px-4 text-[12px] font-semibold tracking-wide text-ink-2 uppercase hover:bg-surface-2/60"
      >
        {title}
        <ChevronDown
          size={14}
          className={cn(
            "text-subtle transition-transform",
            !open && "-rotate-90",
          )}
        />
      </button>
      {open && (
        <div className="flex flex-col gap-4 px-4 pt-1 pb-5">{children}</div>
      )}
    </div>
  );
}

/* -------------------------------- Playground -------------------------------- */

export function Playground({ slug }: { slug: string }) {
  const def = COMPONENTS[slug] as ComponentDefinition<Config>;
  const [config, setConfigState] = useState<Config>(def.defaults);
  const [panelOpen, setPanelOpen] = useState(false);
  const [shared, setShared] = useState(false);

  // Restore configuration from the URL (?config=…) on first load.
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("config");
    if (s) {
      const decoded = decodeConfig(s, def.defaults);
      if (decoded) {
        for (const axis of [
          def.axes.variants,
          def.axes.sizes,
          def.axes.states,
        ]) {
          decoded[axis.key] = sanitizeAxisValue(axis, decoded[axis.key]);
        }
      }
      // Reading the URL is an external system; it is only available after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (decoded) setConfigState(decoded);
    }
  }, [def.defaults, def.axes]);

  // Keep the URL in sync so a configuration can be shared.
  useEffect(() => {
    const enc = encodeConfig(config, def.defaults);
    const url = new URL(window.location.href);
    if (enc) url.searchParams.set("config", enc);
    else url.searchParams.delete("config");
    window.history.replaceState(null, "", url);
  }, [config, def.defaults]);

  const setValue = useCallback(
    (key: string, value: ConfigValue) => {
      setConfigState((prev) => {
        const next = { ...prev, [key]: value };
        const extra = def.onChange?.(key, value, next) ?? {};
        return { ...next, ...extra } as Config;
      });
    },
    [def],
  );
  const setConfig = useCallback(
    (patch: Partial<Config>) =>
      setConfigState((p) => ({ ...p, ...patch }) as Config),
    [],
  );
  const reset = () => setConfigState(def.defaults);

  const tabs = useMemo(() => def.getCode(config), [def, config]);
  const changedAxes = [
    def.axes.variants,
    def.axes.sizes,
    def.axes.states,
  ].filter((a) => config[a.key] !== def.defaults[a.key]).length;
  const changed = Object.keys(config).filter(
    (k) => config[k] !== def.defaults[k],
  ).length;

  const share = async () => {
    if (await copyText(window.location.href)) {
      setShared(true);
      setTimeout(() => setShared(false), 1600);
    }
  };

  const panel = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 flex-none items-center justify-between border-b border-line px-4">
        <div>
          <div className="text-[13px] font-semibold">Customise</div>
          <div className="text-[11.5px] text-subtle">
            {changed
              ? `${changed} change${changed === 1 ? "" : "s"} from default`
              : "Default configuration"}
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={reset}
            disabled={!changed}
            className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-40 disabled:hover:bg-transparent"
          >
            <RotateCcw size={12} /> Reset
          </button>
          <button
            type="button"
            onClick={() => setPanelOpen(false)}
            aria-label="Close controls"
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2 xl:hidden"
          >
            <X size={15} />
          </button>
        </div>
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {def.controls.map((group) => {
          const visible = group.controls.filter(
            (c) => !c.when || c.when(config),
          );
          if (!visible.length) return null;
          return (
            <ControlGroupView key={group.title} title={group.title}>
              {visible.map((c) =>
                c.type === "axis" ? (
                  <div key={c.key} className="flex flex-col gap-2">
                    <div className="flex flex-col">
                      <span className="text-[12.5px] font-medium text-ink-2">
                        {c.label}
                      </span>
                      {c.hint && (
                        <span className="text-[11.5px] leading-4 text-subtle">
                          {c.hint}
                        </span>
                      )}
                    </div>
                    <AxisDropdown
                      full
                      axis={def.axes[c.axis]}
                      value={config[c.key]}
                      onChange={(v) => setValue(c.key, v)}
                    />
                  </div>
                ) : (
                  <Control
                    key={c.key}
                    def={c}
                    value={config[c.key]}
                    onChange={(v) => setValue(c.key, v)}
                  />
                ),
              )}
            </ControlGroupView>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-0 flex-1">
      <div className="min-w-0 flex-1">
        <div className="mx-auto flex max-w-[1120px] flex-col gap-10 px-5 py-8 md:px-8 lg:px-10">
          {/* Header */}
          <header className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-[12.5px] text-subtle">
              <span>Components</span>
              <span>/</span>
              <span className="text-muted">{def.name}</span>
            </div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <h1 className="flex items-center gap-2.5 text-[26px] font-semibold tracking-[-0.02em]">
                  {def.name}
                  {componentTag(def.slug) && (
                    <WipTag>{componentTag(def.slug)}</WipTag>
                  )}
                </h1>
                <p className="mt-2 text-[14px] leading-6 text-muted">
                  {def.description}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={share}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-[12.5px] font-medium shadow-xs hover:bg-surface-2"
                >
                  {shared ? (
                    <Check size={13} className="text-success" />
                  ) : (
                    <Link2 size={13} />
                  )}
                  {shared ? "Link copied" : "Share configuration"}
                </button>
                <button
                  type="button"
                  onClick={() => setPanelOpen(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-md bg-ink px-3 text-[12.5px] font-medium text-white hover:bg-ink-2 xl:hidden"
                >
                  <SlidersHorizontal size={13} /> Customise
                </button>
              </div>
            </div>
          </header>

          {/* Preview */}
          <Section
            id="preview"
            title="Playground"
            description="Variants, sizes and states combine independently."
          >
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {[def.axes.variants, def.axes.sizes, def.axes.states].map(
                  (axis) => (
                    <AxisDropdown
                      key={axis.key}
                      axis={axis}
                      value={config[axis.key]}
                      onChange={(v) => setValue(axis.key, v)}
                    />
                  ),
                )}
                {changedAxes > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfigState((prev) => {
                        let next = { ...prev } as Config;
                        for (const axis of [
                          def.axes.variants,
                          def.axes.sizes,
                          def.axes.states,
                        ]) {
                          next[axis.key] = def.defaults[axis.key];
                          next = {
                            ...next,
                            ...(def.onChange?.(
                              axis.key,
                              def.defaults[axis.key],
                              next,
                            ) ?? {}),
                          } as Config;
                        }
                        return next;
                      })
                    }
                    className="ml-auto inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-surface-2 hover:text-ink"
                  >
                    <RotateCcw size={12} /> Reset
                  </button>
                )}
              </div>
              <PreviewCard def={def} config={config} setConfig={setConfig} />
            </div>
          </Section>

          {/* Code */}
          <Section
            id="code"
            title="Code"
            description="Generated from the configuration above."
          >
            <CodePanel tabs={tabs} componentSlug={def.slug} />
          </Section>

          {/* Installation */}
          <Section id="installation" title="Installation">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="mb-2 text-[12px] font-semibold tracking-wide text-subtle uppercase">
                  1 · Install dependencies
                </div>
                <div className="overflow-hidden rounded-lg border border-line bg-[#fcfcfb]">
                  <CodeBlock
                    code={`npm install ${def.install.dependencies.join(" ")}`}
                    language="bash"
                  />
                </div>
                <div className="mt-4 mb-2 text-[12px] font-semibold tracking-wide text-subtle uppercase">
                  2 · Copy the component files
                </div>
                <ul className="flex flex-col gap-1">
                  {def.install.files.map((f) => (
                    <li key={f} className="font-mono text-[12px] text-ink-2">
                      components/fluidesigns/{f}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[12.5px] text-muted">
                  Use “Download component” in the code panel to get every file
                  at once.
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface p-4">
                <div className="mb-2 text-[12px] font-semibold tracking-wide text-subtle uppercase">
                  Notes
                </div>
                <ul className="flex list-disc flex-col gap-2 pl-4 text-[13px] leading-5 text-muted marker:text-faint">
                  {def.install.notes?.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Section>

          {/* Props */}
          <Section id="props" title="Props">
            <div className="overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full min-w-[640px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-canvas text-[12px] text-muted">
                    <th className="h-9 px-4 font-medium">Prop</th>
                    <th className="h-9 px-4 font-medium">Type</th>
                    <th className="h-9 px-4 font-medium">Default</th>
                    <th className="h-9 px-4 font-medium">Description</th>
                  </tr>
                </thead>
                <tbody>
                  {def.props.map((p) => (
                    <tr
                      key={p.name}
                      className="border-b border-line align-top last:border-0"
                    >
                      <td className="px-4 py-3 font-mono text-[12px] font-medium whitespace-nowrap text-ink">
                        {p.name}
                      </td>
                      <td className="max-w-[260px] px-4 py-3 font-mono text-[11.5px] text-accent">
                        {p.type}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11.5px] whitespace-nowrap text-muted">
                        {p.default ?? "–"}
                      </td>
                      <td className="px-4 py-3 leading-5 text-muted">
                        {p.description}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          {/* Guidelines */}
          <Section id="guidelines" title="Usage guidelines">
            <div className="grid gap-4 lg:grid-cols-3">
              {(
                [
                  ["Do", def.guidelines.use, "bg-success"],
                  ["Avoid", def.guidelines.avoid, "bg-danger"],
                  ["Accessibility", def.guidelines.accessibility, "bg-accent"],
                ] as const
              ).map(([title, items, dot]) => (
                <div
                  key={title}
                  className="rounded-xl border border-line bg-surface p-4"
                >
                  <div className="mb-3 flex items-center gap-2 text-[13px] font-semibold">
                    <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
                    {title}
                  </div>
                  <ul className="flex flex-col gap-2.5 text-[13px] leading-5 text-muted">
                    {items.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>

      {/* Right panel: docked on xl, drawer below */}
      <aside className="sticky top-0 hidden h-dvh w-[300px] flex-none border-l border-line bg-surface xl:block">
        {panel}
      </aside>
      {panelOpen && (
        <div className="fixed inset-0 z-40 xl:hidden">
          <div
            className="absolute inset-0 bg-ink/30"
            onClick={() => setPanelOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 right-0 w-[320px] max-w-[90vw] border-l border-line bg-surface shadow-lg">
            {panel}
          </aside>
        </div>
      )}
    </div>
  );
}
