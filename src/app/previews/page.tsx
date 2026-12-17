import type { Metadata } from "next";
import { NAVIGATION } from "@/registry/navigation";
import { DemoPlayer } from "@/components/previews/demo-player";

export const metadata: Metadata = { title: "Previews" };

export default function PreviewsPage() {
  const components = NAVIGATION.find((s) => s.base === "/components")!;
  const ready = components.items.filter((i) => i.status === "ready");

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-14 px-5 py-10 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className="text-[12.5px] font-medium text-subtle">Previews</div>
        <h1 className="mt-3 text-[28px] leading-[1.15] font-semibold tracking-[-0.025em]">Every component, in motion</h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          Each preview plays a short script of real interactions on the live component: sorting, selecting, filtering,
          opening and closing, and switching variants, sizes and states. Pause at any point, change the speed, jump to a
          step, or restart from the beginning. Clicking inside a preview pauses it so you can take over. Below each one,
          shorter clips focus on a single interaction: some loop while they are on screen, others play when you hover them.
        </p>
      </header>
      {ready.map((c) => (
        <DemoPlayer key={c.slug} slug={c.slug} />
      ))}
    </div>
  );
}
