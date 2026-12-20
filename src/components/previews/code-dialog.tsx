"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Dialog } from "radix-ui";
import { ArrowUpRight, Code2, X } from "lucide-react";
import { COMPONENTS } from "@/registry/components";
import type { Config } from "@/registry/types";
import { cn } from "@/lib/cn";
import { CodePanel } from "@/components/playground/code-panel";
import { encodeConfig } from "@/lib/config-url";

/**
 * A button that opens a component's code in a modal: every export format with
 * View, Copy and Download, generated for the given configuration. Used once in
 * the Previews tab bar (component defaults) and on each preview and clip (that
 * preview's own setup).
 */
export function CodeDialog({
  slug,
  config,
  title,
  size = "md",
}: {
  slug: string;
  /** Configuration to generate code for, on top of the component defaults. */
  config?: Partial<Config>;
  /** What the code is for, e.g. an interaction name. Defaults to the component. */
  title?: string;
  size?: "md" | "sm";
}) {
  const def = COMPONENTS[slug];
  const [open, setOpen] = useState(false);
  const full = useMemo(
    () => (def ? ({ ...def.defaults, ...(config ?? {}) } as Config) : null),
    [def, config],
  );
  // Only build the code once the modal is opened.
  const tabs = useMemo(
    () => (open && def && full ? def.getCode(full) : null),
    [open, def, full],
  );
  if (!def || !full) return null;
  const enc = encodeConfig(full, def.defaults);
  const playground = `/components/${slug}${enc ? `?config=${enc}` : ""}`;
  const heading = title ? `${title}: code` : `${def.name} code`;

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        {size === "md" ? (
          <button
            type="button"
            data-get-code
            aria-label="Get code"
            className="inline-flex h-9 flex-none items-center gap-2 rounded-lg bg-ink px-3.5 text-[13px] font-medium text-white shadow-xs transition-colors hover:bg-ink/85 focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:outline-none"
          >
            <Code2 size={15} />
            <span className="hidden sm:inline">Get code</span>
          </button>
        ) : (
          <button
            type="button"
            data-code-button
            aria-label={
              title ? `View code for ${title}` : `View ${def.name} code`
            }
            title="View and copy the code for this setup"
            className="inline-flex h-6 flex-none items-center gap-1 rounded-full border border-line bg-surface px-2 text-[11.5px] font-medium text-muted transition-colors hover:border-ink/20 hover:text-ink focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none"
          >
            <Code2 size={12} />
            Code
          </button>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-[rgb(16_24_40/0.32)] backdrop-blur-[2px]" />
        <Dialog.Content
          data-code-dialog
          aria-describedby={undefined}
          className="fixed top-1/2 left-1/2 z-[80] flex max-h-[min(86dvh,820px)] w-[min(960px,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-line bg-canvas shadow-[0_24px_48px_-12px_rgb(16_24_40/0.25)] focus:outline-none"
        >
          <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4">
            <div className="min-w-0">
              <Dialog.Title className="text-[17px] font-semibold tracking-[-0.01em]">
                {heading}
              </Dialog.Title>
              <p className="mt-1 text-[13px] text-muted">
                {title
                  ? `The ${def.name.toLowerCase()} exactly as set up in this preview. `
                  : "The default setup. "}
                View it in each format, copy a file or download the whole
                component.{" "}
                <Link
                  href={playground}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "inline-flex items-center gap-0.5 font-medium text-ink underline decoration-line underline-offset-2 hover:decoration-ink",
                  )}
                >
                  Customise it in the playground
                  <ArrowUpRight size={13} />
                </Link>
              </p>
            </div>
            <Dialog.Close
              aria-label="Close"
              className="grid h-8 w-8 flex-none place-items-center rounded-md text-muted hover:bg-surface-2 hover:text-ink"
            >
              <X size={16} />
            </Dialog.Close>
          </div>
          <div className="scrollbar-thin min-h-0 flex-1 overflow-auto px-5 pb-5">
            {tabs && <CodePanel tabs={tabs} componentSlug={slug} />}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
