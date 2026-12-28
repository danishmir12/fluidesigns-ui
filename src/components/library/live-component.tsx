"use client";

import { useState } from "react";
import { COMPONENTS } from "@/registry/components";
import type { Config } from "@/registry/types";

/** A component in its default setup, ready to use, with its hints underneath. */
export function LiveComponent({ slug }: { slug: string }) {
  const def = COMPONENTS[slug];
  const [config, setConfig] = useState<Config>(def.defaults);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <def.Preview config={config} setConfig={(patch) => setConfig((c) => ({ ...c, ...patch }) as Config)} infoSlot={slot} />
      <div ref={setSlot} />
    </div>
  );
}
