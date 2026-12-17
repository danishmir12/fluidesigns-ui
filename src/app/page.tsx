import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { NAVIGATION } from "@/registry/navigation";

export default function Home() {
  const [foundations, components] = NAVIGATION;
  const ready = components.items.filter((i) => i.status === "ready");
  const planned = components.items.filter((i) => i.status === "planned");

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-12 px-5 py-10 md:px-8 lg:px-10">
      <header className="max-w-2xl">
        <div className="text-[12.5px] font-medium text-subtle">Fluidesigns · Component library</div>
        <h1 className="mt-3 text-[32px] leading-[1.15] font-semibold tracking-[-0.025em]">
          Components you can explore, tune and ship.
        </h1>
        <p className="mt-3 text-[15px] leading-7 text-muted">
          Every component has a live playground with variants, sizes and states, controls for its design tokens, and
          export to React, Next.js, HTML, CSS, Tailwind and TypeScript that reflects the configuration you chose.
        </p>
        <Link
          href="/previews"
          className="mt-5 inline-flex h-9 items-center gap-2 rounded-md bg-ink px-3.5 text-[13px] font-medium text-white hover:bg-ink-2"
        >
          <Play size={13} fill="currentColor" /> Watch the previews
        </Link>
      </header>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[15px] font-semibold">Available now</h2>
          <span className="text-[12.5px] text-subtle">{ready.length} components</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {ready.map((c) => (
            <Link
              key={c.slug}
              href={`/components/${c.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-line bg-surface p-5 shadow-xs transition-[border-color,box-shadow] hover:border-line-strong hover:shadow-sm"
            >
              <div className="mb-8">
                {c.slug === "data-tables" ? <TableGlyph /> : <ModalGlyph />}
              </div>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="text-[15px] font-semibold">{c.title}</div>
                  <div className="mt-1 text-[13px] text-muted">{c.summary}</div>
                </div>
                <ArrowUpRight size={16} className="flex-none text-subtle transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-8 md:grid-cols-2">
        <div>
          <h2 className="mb-3 text-[15px] font-semibold">Foundations</h2>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            {foundations.items.map((f) => (
              <Link key={f.slug} href={`/foundations/${f.slug}`} className="flex items-center justify-between border-b border-line px-4 py-3 text-[13px] last:border-0 hover:bg-canvas">
                <span className="font-medium">{f.title}</span>
                <span className="text-muted">{f.summary}</span>
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-3 text-[15px] font-semibold">Planned</h2>
          <div className="flex flex-wrap gap-2">
            {planned.map((p) => (
              <Link key={p.slug} href={`/components/${p.slug}`} className="rounded-md border border-dashed border-line-strong px-3 py-1.5 text-[13px] text-muted hover:border-ink/40 hover:text-ink">
                {p.title}
              </Link>
            ))}
          </div>
          <p className="mt-4 text-[13px] leading-6 text-muted">
            New components plug into the same registry: a folder in <code className="font-mono text-[12px] text-ink">src/library</code>,
            a definition with controls and code generators, and one line in the registry.
          </p>
        </div>
      </section>
    </div>
  );
}

function TableGlyph() {
  return (
    <div aria-hidden className="overflow-hidden rounded-lg border border-line">
      <div className="flex h-7 items-center gap-6 border-b border-line bg-canvas px-3">
        {[40, 28, 34, 22].map((w, i) => <div key={i} className="h-1.5 rounded bg-surface-3" style={{ width: w }} />)}
      </div>
      {[0, 1, 2].map((r) => (
        <div key={r} className={`flex h-8 items-center gap-6 border-b border-line px-3 last:border-0 ${r === 1 ? "bg-accent-soft" : ""}`}>
          {[64, 36, 44, 26].map((w, i) => (
            <div key={i} className={`h-1.5 rounded ${i === 2 ? (r === 2 ? "bg-warning/40" : "bg-success/40") : "bg-surface-3"}`} style={{ width: w - r * 4 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

function ModalGlyph() {
  return (
    <div aria-hidden className="relative grid h-[121px] place-items-center overflow-hidden rounded-lg bg-ink/[0.06]">
      <div className="w-56 rounded-lg border border-line bg-surface shadow-md">
        <div className="flex gap-2.5 p-3">
          <div className="h-6 w-6 rounded-md bg-danger-soft" />
          <div className="flex flex-1 flex-col gap-1.5 pt-0.5">
            <div className="h-1.5 w-24 rounded bg-ink/70" />
            <div className="h-1.5 w-36 rounded bg-surface-3" />
          </div>
        </div>
        <div className="flex justify-end gap-1.5 border-t border-line bg-canvas px-3 py-2">
          <div className="h-5 w-12 rounded border border-line bg-surface" />
          <div className="h-5 w-14 rounded bg-danger" />
        </div>
      </div>
    </div>
  );
}
