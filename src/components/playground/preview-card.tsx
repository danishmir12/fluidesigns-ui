"use client";

import { useState, type ReactNode, type Ref } from "react";
import type { ComponentDefinition, Config } from "@/registry/types";
import { cn } from "@/lib/cn";

/**
 * The card around a live component. Only the component sits inside it; the
 * preview's hints, action log and helper buttons render below the card.
 */
export function PreviewCard({
  def,
  config,
  setConfig,
  stageRef,
  overlay,
  onPointerDownCapture,
  showInfo = true,
  compact = false,
}: {
  def: ComponentDefinition<Config>;
  config: Config;
  setConfig: (patch: Partial<Config>) => void;
  stageRef?: Ref<HTMLDivElement>;
  /** Extra layer drawn over the component (e.g. the demo cursor). */
  overlay?: ReactNode;
  onPointerDownCapture?: (e: React.PointerEvent) => void;
  /** Show the preview's hints and action log under the card. */
  showInfo?: boolean;
  /** Tighter padding, for small cards such as the Previews page clips. */
  compact?: boolean;
}) {
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [top, setTop] = useState<HTMLDivElement | null>(null);
  const Preview = def.Preview;
  const flush = def.previewLayout === "flush";
  return (
    <div className="flex flex-col gap-3">
      <div ref={setTop} data-preview-top className={showInfo ? "empty:hidden" : "hidden"} />
      <div
        ref={stageRef}
        data-preview-card
        onPointerDownCapture={onPointerDownCapture}
        className={cn(
          "relative border border-line",
          flush ? "fd-stage overflow-hidden rounded-2xl" : cn("fd-stage fd-center grid grid-cols-[minmax(0,1fr)] content-center", compact ? "rounded-xl p-3 md:p-5" : "min-h-[420px] rounded-2xl p-3 sm:p-6 md:p-12"),
        )}
      >
        <Preview config={config} setConfig={setConfig} infoSlot={slot} topSlot={top} />
        {overlay}
      </div>
      <div ref={setSlot} data-preview-info className={showInfo ? "empty:hidden" : "hidden"} />
    </div>
  );
}
