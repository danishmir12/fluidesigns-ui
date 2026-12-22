"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { COMPONENTS } from "@/registry/components";
import { findAnyItem } from "@/registry/navigation";
import { Breadcrumb, PrevNext } from "@/components/nav/relations";
import { CodePanel } from "@/components/playground/code-panel";
import { WipTag } from "@/components/shell/wip-tag";
import { kitCode } from "@/lib/kit-code";
import { AnnotationReviewScreen } from "@/templates/annotation-review/annotation-review-screen";
import { AgentRunScreen } from "@/templates/agent-run/agent-run-screen";
import { DeploymentConsoleScreen } from "@/templates/deployment-console/deployment-console-screen";
import { SecurityAccessScreen } from "@/templates/security-access/security-access-screen";
import { ProvenanceTrailScreen } from "@/templates/provenance-trail/provenance-trail-screen";
import { UsageCostScreen } from "@/templates/usage-cost/usage-cost-screen";

/** Example screens per kit. */
const EXAMPLES: Record<string, { Screen: () => React.ReactNode; component: string; note: string }> = {
  "annotation-review": {
    Screen: AnnotationReviewScreen,
    component: "AnnotationReviewScreen",
    note: "One clip, three annotators, seven spans. Click a segment on the timeline, then Accept, Fix or Reject it. Zoom the timeline to check short spans. Turn on auto-advance in the queue bar to jump to the next open span after each decision.",
  },
  "provenance-trail": {
    Screen: ProvenanceTrailScreen,
    component: "ProvenanceTrailScreen",
    note: "One licensed dataset, start to finish. Step through the consent versions, open a step to see why clips were left out, drag across the days in the ledger. Build an evidence pack and it appears in the ledger as a new entry.",
  },
  "deployment-console": {
    Screen: DeploymentConsoleScreen,
    component: "DeploymentConsoleScreen",
    note: "One hospital group, five models. Ward notes has a new version that fails on long notes: find the errors in the logs, then roll it back and watch the warning clear on the floor plan. Pick another model and everything below follows.",
  },
  "security-access": {
    Screen: SecurityAccessScreen,
    component: "SecurityAccessScreen",
    note: "One hospital group running private models inside the EU. Pick data on the map, change a role, rotate a key, type an email to see how that person signs in. Every change you make is written to the audit log, so the export at the bottom counts it.",
  },
  "usage-cost": {
    Screen: UsageCostScreen,
    component: "UsageCostScreen",
    note: "One company's December. Drag the limit and the forecast and the alerts follow it. Open a model, team or feature to see only its spend in the forecast. Point at the marked day to see what went wrong.",
  },
  "agent-run": {
    Screen: AgentRunScreen,
    component: "AgentRunScreen",
    note: "One run, paused before the first booking. Press Resume to let it carry on, or take over and do a step yourself. Pick another sailing in the reasoning before it books. The run plays at four times its real speed.",
  },
};

/**
 * A kit: a set of components that make up one screen type. Shows an example
 * screen composed from them, links to each component's playground, and the
 * example's code.
 */
export function KitPage({ slug }: { slug: string }) {
  const found = findAnyItem(slug)!;
  const parts = found.item.composedOf ?? [];
  const example = EXAMPLES[slug];
  const tabs = example ? kitCode(slug, example.component, parts) : [];

  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-10 px-5 py-8 md:px-8 lg:px-10">
      <header className="flex flex-col gap-3">
        <Breadcrumb slug={slug} />
        <div className="max-w-2xl">
          <h1 className="flex items-center gap-2.5 text-[26px] font-semibold tracking-[-0.02em]">
            {found.item.title}
            {found.item.tag && <WipTag>{found.item.tag}</WipTag>}
          </h1>
          <p className="mt-2 text-[14px] leading-6 text-muted">{found.item.summary}</p>
        </div>
      </header>

      <section aria-labelledby="kit-parts" className="flex flex-col gap-4">
        <div>
          <h2 id="kit-parts" className="text-[16px] font-semibold tracking-[-0.01em]">
            {parts.length} components
          </h2>
          <p className="mt-1 text-[13.5px] text-muted">Each has its own playground, variants, sizes, states and code. Use them alone or together.</p>
        </div>
        <div data-kit-grid className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {parts.map((p, i) => {
            const def = COMPONENTS[p];
            const item = findAnyItem(p)?.item;
            if (!def || !item) return null;
            return (
              <Link
                key={p}
                href={`${found.section.base}/${p}`}
                className="group flex flex-col gap-2 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong hover:bg-surface-2"
              >
                <span className="flex items-center justify-between font-mono text-[11px] text-subtle">
                  0{i + 1}
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                </span>
                <span className="text-[14px] font-semibold">{def.name}</span>
                <span className="text-[12.5px] leading-5 text-muted">{item.summary}</span>
                <span className="mt-auto pt-1 text-[11.5px] text-subtle">{def.axes.variants.options.map((o) => o.label).join(" · ")}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {example && (
        <section aria-labelledby="kit-example" className="flex flex-col gap-4">
          <div>
            <h2 id="kit-example" className="text-[16px] font-semibold tracking-[-0.01em]">
              Example: put together
            </h2>
            <p className="mt-1 max-w-3xl text-[13.5px] text-muted">{example.note}</p>
          </div>
          <div data-kit-example className="fd-stage rounded-xl border border-line p-3 md:p-5">
            <example.Screen />
          </div>
        </section>
      )}

      {tabs.length > 0 && (
        <section aria-labelledby="kit-code" className="flex flex-col gap-4">
          <div>
            <h2 id="kit-code" className="text-[16px] font-semibold tracking-[-0.01em]">
              Code for the example
            </h2>
            <p className="mt-1 text-[13.5px] text-muted">The screen above is only layout and shared state on top of the components.</p>
          </div>
          <CodePanel tabs={tabs} componentSlug={slug} />
        </section>
      )}

      <PrevNext slug={slug} />
    </div>
  );
}
