"use client";

import { useEffect, useState } from "react";
import { Check, Code, Copy, Eye } from "lucide-react";
import { cn } from "@/lib/cn";
import { copyText } from "./code-panel";

export type View = "preview" | "code";

/** Preview / Code switch above a component or an example screen. */
export function ViewTabs({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div role="group" aria-label="View" className="flex flex-none rounded-full bg-surface-3/80 p-[3px]">
      {(
        [
          ["preview", "Preview", Eye],
          ["code", "Code", Code],
        ] as const
      ).map(([id, label, Icon]) => (
        <button
          key={id}
          type="button"
          data-view={id}
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className={cn(
            "inline-flex h-[30px] items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors",
            view === id ? "bg-surface text-ink shadow-[0_1px_2px_rgb(0_0_0/0.08),0_0_0_0.5px_rgb(0_0_0/0.06)]" : "text-muted hover:text-ink",
          )}
        >
          <Icon size={14} />
          {label}
        </button>
      ))}
    </div>
  );
}

export function CopyButton({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);
  return (
    <button
      type="button"
      data-copy-example
      title="Copy the example"
      onClick={async () => {
        if (await copyText(code)) setCopied(true);
      }}
      className="inline-flex h-[30px] flex-none items-center gap-1.5 rounded-lg bg-ink px-3 text-[13px] font-medium text-white transition-colors hover:bg-ink-2"
    >
      {copied ? <Check size={14} /> : <Copy size={14} />}
      <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
    </button>
  );
}
