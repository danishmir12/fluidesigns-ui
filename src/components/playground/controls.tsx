"use client";

import { useId, useState, type ReactNode } from "react";
import type { ControlDef, Config, ConfigValue } from "@/registry/types";
import { cn } from "@/lib/cn";

function Row({ label, hint, htmlFor, children, inline }: { label: string; hint?: string; htmlFor?: string; children: ReactNode; inline?: boolean }) {
  return (
    <div className={cn("flex gap-2", inline ? "items-center justify-between" : "flex-col")}>
      <div className="flex min-w-0 flex-col">
        <label htmlFor={htmlFor} className="text-[12.5px] font-medium text-ink-2">
          {label}
        </label>
        {hint && <span className="text-[11.5px] leading-4 text-subtle">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

export function Segmented({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: { label: string; value: string }[];
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex rounded-md bg-surface-2 p-0.5">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              "h-7 flex-1 rounded-[5px] px-1.5 text-[12px] font-medium whitespace-nowrap transition-colors",
              active ? "bg-surface text-ink shadow-[0_1px_2px_rgb(17_19_24/0.08),0_0_0_1px_rgb(17_19_24/0.04)]" : "text-muted hover:text-ink",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Select({
  id,
  value,
  options,
  onChange,
}: {
  id?: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-8 w-full appearance-none rounded-md border border-line bg-surface bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2210%22%20height=%2210%22%20viewBox=%220%200%2024%2024%22%20fill=%22none%22%20stroke=%22%238a8f99%22%20stroke-width=%222.5%22%3E%3Cpath%20d=%22m6%209%206%206%206-6%22/%3E%3C/svg%3E')] bg-[position:right_10px_center] bg-no-repeat pr-7 pl-2.5 text-[13px] text-ink transition-colors hover:border-line-strong focus:border-accent focus:outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function Toggle({ id, checked, onChange, label }: { id?: string; checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-[18px] w-[30px] flex-none rounded-full transition-colors",
        checked ? "bg-accent" : "bg-line-strong",
      )}
    >
      <span
        className={cn(
          "absolute top-[2px] left-[2px] h-[14px] w-[14px] rounded-full bg-white shadow-[0_1px_2px_rgb(0_0_0/0.2)] transition-transform duration-150 ease-out-quart",
          checked && "translate-x-[12px]",
        )}
      />
    </button>
  );
}

function Slider({
  id,
  value,
  min,
  max,
  step = 1,
  unit,
  onChange,
}: {
  id: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div className="flex items-center gap-3">
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="fd-range h-1 flex-1 cursor-pointer appearance-none rounded-full"
        style={{ background: `linear-gradient(to right, var(--color-ink) ${pct}%, var(--color-surface-3) ${pct}%)` }}
      />
      <div className="flex h-7 w-[64px] items-center rounded-md border border-line bg-surface px-2 focus-within:border-accent">
        <input
          type="number"
          aria-label="Value"
          value={draft ?? value}
          min={min}
          max={max}
          step={step}
          onChange={(e) => {
            // Let people type freely; commit only values inside the range.
            setDraft(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value !== "" && !Number.isNaN(n) && n >= min && n <= max) onChange(n);
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          }}
          className="w-full min-w-0 bg-transparent text-right text-[12px] tabular-nums outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        {unit && <span className="ml-0.5 text-[11px] text-subtle">{unit}</span>}
      </div>
    </div>
  );
}

function ColorInput({
  id,
  value,
  swatches = [],
  onChange,
}: {
  id: string;
  value: string;
  swatches?: string[];
  onChange: (v: string) => void;
}) {
  const isHex = /^#[0-9a-f]{6}$/i.test(value);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <label
          className="relative h-7 w-7 flex-none cursor-pointer overflow-hidden rounded-md border border-line-strong"
          style={{
            background:
              value === "transparent"
                ? "repeating-conic-gradient(#e5e5e1 0% 25%, #fff 0% 50%) 50% / 8px 8px"
                : value,
          }}
        >
          <span className="sr-only">Pick colour</span>
          <input
            type="color"
            value={isHex ? value : "#ffffff"}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
        <input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          spellCheck={false}
          className="h-7 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 font-mono text-[12px] text-ink outline-none focus:border-accent"
        />
      </div>
      {swatches.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {swatches.map((s) => (
            <button
              key={s}
              type="button"
              title={s}
              aria-label={`Use ${s}`}
              onClick={() => onChange(s)}
              className={cn(
                "h-5 w-5 rounded-[5px] border transition-transform hover:scale-110",
                s.toLowerCase() === value.toLowerCase() ? "border-ink ring-2 ring-ink/15" : "border-line-strong",
              )}
              style={{
                background: s === "transparent" ? "repeating-conic-gradient(#e5e5e1 0% 25%, #fff 0% 50%) 50% / 6px 6px" : s,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function Control<C extends Config>({
  def,
  value,
  onChange,
}: {
  def: ControlDef<C>;
  value: ConfigValue;
  onChange: (v: ConfigValue) => void;
}) {
  const id = useId();
  const asType = (v: string): ConfigValue => (typeof value === "number" ? Number(v) : v);
  switch (def.type) {
    case "segmented":
      return (
        <Row label={def.label} hint={def.hint}>
          <Segmented label={def.label} value={String(value)} options={def.options} onChange={(v) => onChange(asType(v))} />
        </Row>
      );
    case "select":
      return (
        <Row label={def.label} hint={def.hint} htmlFor={id}>
          <Select id={id} value={String(value)} options={def.options} onChange={(v) => onChange(asType(v))} />
        </Row>
      );
    case "slider":
      return (
        <Row label={def.label} hint={def.hint} htmlFor={id}>
          <Slider id={id} value={Number(value)} min={def.min} max={def.max} step={def.step} unit={def.unit} onChange={onChange} />
        </Row>
      );
    case "toggle":
      return (
        <Row label={def.label} hint={def.hint} htmlFor={id} inline>
          <Toggle id={id} label={def.label} checked={Boolean(value)} onChange={onChange} />
        </Row>
      );
    case "axis":
      return null;
    case "color":
      return (
        <Row label={def.label} hint={def.hint} htmlFor={id}>
          <ColorInput id={id} value={String(value)} swatches={def.swatches} onChange={onChange} />
        </Row>
      );
  }
}
