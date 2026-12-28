"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { COMPONENTS } from "@/registry/components";
import type { ComponentDefinition, Config, ConfigValue } from "@/registry/types";
import { sanitizeAxisValue } from "@/lib/axis";
import { AxisDropdown } from "./axis-dropdown";
import { cn } from "@/lib/cn";
import { Control } from "./controls";
import { CodePanel } from "./code-panel";
import { decodeConfig, encodeConfig } from "@/lib/config-url";
import { CodeBlock } from "./code-block";
import { PreviewCard } from "./preview-card";
import { Breadcrumb, Related } from "@/components/nav/relations";
import { DocList, DocSection, PageColumn, PageHeader } from "@/components/library/ui";
import { CopyButton, ViewTabs, type View } from "./view-tabs";

/* ------------------------------ URL persistence ----------------------------- */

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
        className="flex h-10 w-full items-center justify-between px-4 text-[13px] font-medium text-ink"
      >
        {title}
        <ChevronDown size={14} className={cn("text-subtle transition-transform", !open && "-rotate-90")} />
      </button>
      {open && <div className="flex flex-col gap-4 px-4 pt-1 pb-5">{children}</div>}
    </div>
  );
}

/* -------------------------------- Playground -------------------------------- */

export function Playground({ slug }: { slug: string }) {
  const def = COMPONENTS[slug] as ComponentDefinition<Config>;
  const [config, setConfigState] = useState<Config>(def.defaults);
  const [panelOpen, setPanelOpen] = useState(false);
  const [view, setView] = useState<View>("preview");

  // Restore configuration from the URL (?config=…) on first load.
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("config");
    if (s) {
      const decoded = decodeConfig(s, def.defaults);
      if (decoded) {
        for (const axis of [def.axes.variants, def.axes.sizes, def.axes.states]) {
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
  const setConfig = useCallback((patch: Partial<Config>) => setConfigState((p) => ({ ...p, ...patch }) as Config), []);
  const reset = () => setConfigState(def.defaults);

  const tabs = useMemo(() => def.getCode(config), [def, config]);
  const axes = [def.axes.variants, def.axes.sizes, def.axes.states];
  const changedAxes = axes.filter((a) => config[a.key] !== def.defaults[a.key]).length;
  const changed = Object.keys(config).filter((k) => config[k] !== def.defaults[k]).length;

  const panel = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 flex-none items-center justify-between border-b border-line pr-2.5 pl-4">
        <div>
          <div className="text-[13px] font-medium">Customise</div>
          <div className="text-[11.5px] text-subtle">{changed ? `${changed} change${changed === 1 ? "" : "s"} from default` : "Default configuration"}</div>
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
            className="grid h-7 w-7 place-items-center rounded-md text-muted hover:bg-surface-2"
          >
            <X size={15} />
          </button>
        </div>
      </div>
      <div className="scrollbar-thin flex-1 overflow-y-auto">
        {def.controls.map((group) => {
          const visible = group.controls.filter((c) => !c.when || c.when(config));
          if (!visible.length) return null;
          return (
            <ControlGroupView key={group.title} title={group.title}>
              {visible.map((c) =>
                c.type === "axis" ? (
                  <div key={c.key} className="flex flex-col gap-2">
                    <div className="flex flex-col">
                      <span className="text-[12.5px] font-medium text-ink-2">{c.label}</span>
                      {c.hint && <span className="text-[11.5px] leading-4 text-subtle">{c.hint}</span>}
                    </div>
                    <AxisDropdown full axis={def.axes[c.axis]} value={config[c.key]} onChange={(v) => setValue(c.key, v)} />
                  </div>
                ) : (
                  <Control key={c.key} def={c} value={config[c.key]} onChange={(v) => setValue(c.key, v)} />
                ),
              )}
            </ControlGroupView>
          );
        })}
      </div>
    </div>
  );

  const resetAxes = () =>
    setConfigState((prev) => {
      let next = { ...prev } as Config;
      for (const axis of axes) {
        next[axis.key] = def.defaults[axis.key];
        next = { ...next, ...(def.onChange?.(axis.key, def.defaults[axis.key], next) ?? {}) } as Config;
      }
      return next;
    });
  // The example file: the shortest thing to paste.
  const example = tabs[0].files[0];

  return (
    <div className="flex min-h-0 flex-1">
      <div className="min-w-0 flex-1">
        <PageColumn>
          <Breadcrumb slug={def.slug} />
          <PageHeader title={def.name} lead={def.description} />

          <section id="preview" aria-label="Preview" className="mt-8 scroll-mt-6">
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
              <ViewTabs view={view} onChange={setView} />
              <div className="ml-auto flex flex-wrap items-center gap-1">
                {axes.map((axis) => (
                  <AxisDropdown key={axis.key} axis={axis} value={config[axis.key]} onChange={(v) => setValue(axis.key, v)} />
                ))}
                {changedAxes > 0 && (
                  <button type="button" onClick={resetAxes} aria-label="Reset variant, size and state" title="Reset variant, size and state" className={iconButton}>
                    <RotateCcw size={14} />
                  </button>
                )}
                <button
                  type="button"
                  data-customise
                  aria-pressed={panelOpen}
                  aria-label="Customise"
                  title="Customise"
                  onClick={() => setPanelOpen(!panelOpen)}
                  className={cn(iconButton, "mr-1.5", panelOpen && "bg-surface-3 text-ink")}
                >
                  <SlidersHorizontal size={14} />
                </button>
                <CopyButton code={example.code} />
              </div>
            </div>
            <div hidden={view !== "preview"}>
              <PreviewCard def={def} config={config} setConfig={setConfig} />
            </div>
            {view === "code" && <CodePanel tabs={tabs} componentSlug={def.slug} />}
          </section>

          <DocSection id="when-to-use" title="When to use">
            <DocList items={def.guidelines.use} />
          </DocSection>
          <DocSection id="when-not-to-use" title="When not to use">
            <DocList items={def.guidelines.avoid} />
          </DocSection>

          <DocSection id="installation" title="Installation" description="Install the dependencies, then copy these files into components/fluidesigns. The Code tab has them all, with a download.">
            <div className="overflow-hidden rounded-xl border border-line bg-surface">
              <CodeBlock code={`npm install ${def.install.dependencies.join(" ")}`} language="bash" />
              <ul className="flex flex-col gap-1.5 border-t border-line px-5 py-4 font-mono text-[12.5px] text-muted">
                {def.install.files.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
            {def.install.notes && (
              <div className="mt-4">
                <DocList items={def.install.notes} />
              </div>
            )}
          </DocSection>

          <DocSection id="usage" title="Usage" description="Follows the variant, size and state picked above.">
            <div className="scrollbar-thin max-h-[420px] overflow-auto rounded-xl border border-line bg-surface">
              <CodeBlock code={example.code} language={example.language} />
            </div>
          </DocSection>

          <DocSection id="props" title="API reference">
            <div className="scrollbar-thin overflow-x-auto rounded-xl border border-line bg-surface p-1">
              <table className="w-full min-w-[640px] text-left text-[13px] leading-5">
                <thead>
                  <tr className="text-muted">
                    {["Prop", "Type", "Default", "Description"].map((h) => (
                      <th key={h} className="h-10 px-3.5 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {def.props.map((p) => (
                    <tr key={p.name} className="align-top odd:bg-surface-2/70">
                      <td className="rounded-l-lg px-3.5 py-3 font-mono text-[12px] whitespace-nowrap text-ink">{p.name}</td>
                      <td className="max-w-[260px] px-3.5 py-3 font-mono text-[12px] text-muted">{p.type}</td>
                      <td className="px-3.5 py-3 font-mono text-[12px] whitespace-nowrap text-muted">{p.default ?? "–"}</td>
                      <td className="rounded-r-lg px-3.5 py-3 text-muted">{p.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </DocSection>

          <DocSection id="accessibility" title="Accessibility">
            <DocList items={def.guidelines.accessibility} />
          </DocSection>

          <Related slug={def.slug} />
        </PageColumn>
      </div>

      {/* Customise: closed until asked for. Beside the page on xl, a drawer below. */}
      {panelOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-ink/20 xl:hidden" onClick={() => setPanelOpen(false)} aria-hidden />
          <aside
            data-customise-panel
            aria-label="Customise"
            className="fixed inset-y-0 right-0 z-40 w-[320px] max-w-[90vw] border-l border-line bg-surface shadow-lg xl:sticky xl:top-2 xl:z-auto xl:h-[calc(100dvh-16px)] xl:w-[300px] xl:flex-none xl:overflow-hidden xl:rounded-r-2xl xl:shadow-none"
          >
            {panel}
          </aside>
        </>
      )}
    </div>
  );
}

const iconButton = "grid h-[30px] w-[30px] place-items-center rounded-lg text-muted transition-colors hover:bg-surface-3/70 hover:text-ink";
