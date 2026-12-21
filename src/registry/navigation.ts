/**
 * Site structure: the AI screen library, grouped by the four layers of the AI
 * stack. Each layer lists the screen types AI companies need; a screen is
 * "ready" once it has a playground, "planned" until then.
 *
 *   Data for AI                 sourcing, labelling and licensing training data
 *   Private AI and deployment   running and tuning models inside the client's walls
 *   Testing and monitoring      knowing the AI works, before and after launch
 *   Agents and decisions        AI that does work and helps leaders decide
 *
 * A built screen type is a kit: components in src/library/<name>/, each listed
 * here with `parent` set to the kit, and the kit item naming them in
 * `composedOf`. The kit page shows an example screen from src/templates/<kit>/.
 * To add a component: build it (component, types, css, definition.tsx),
 * register its definition in src/registry/components.ts, and list it here as
 * "ready" (the slug must match the definition's).
 *
 * The earlier atoms / molecules / pages library is kept in archive/atomic-library.
 */
export type NavStatus = "ready" | "planned";

export type LayerBase = "/data" | "/private-ai" | "/evals" | "/agents";

export interface NavItem {
  slug: string;
  title: string;
  status: NavStatus;
  summary: string;
  /** What the screen has to show, from the reference brief. */
  brief?: string[];
  /** Short label shown next to the name, e.g. "WIP" while a component is still being finished. */
  tag?: string;
  /** Slugs of other library items this one is built from. */
  composedOf?: string[];
  /** Slug of the kit this component belongs to; shown nested under it. */
  parent?: string;
}

export interface NavSection {
  title: string;
  base: "/foundations" | LayerBase;
  /** One line on what lives in this layer. */
  description: string;
  /** Who buys screens in this layer and what they need to see. */
  audience?: string;
  items: NavItem[];
}

/** Dot colour per layer, used across the sidebar, chips and indexes. */
export const LAYER_COLOR: Record<string, string> = {
  "/data": "#f2b45a",
  "/private-ai": "#8ea2ff",
  "/evals": "#5fd4b8",
  "/agents": "#ff8f86",
};

export const NAVIGATION: NavSection[] = [
  {
    title: "Foundations",
    base: "/foundations",
    description: "Colour, type, spacing and the other values every component is made of.",
    items: [
      { slug: "colours", title: "Colours", status: "ready", summary: "Neutrals, accent and status colours." },
      { slug: "typography", title: "Typography", status: "ready", summary: "Type scale, weights and usage." },
      { slug: "spacing", title: "Spacing", status: "ready", summary: "4px-based spacing scale." },
      { slug: "radius", title: "Border radius", status: "ready", summary: "Corner radius scale." },
      { slug: "shadows", title: "Shadows", status: "ready", summary: "Elevation levels." },
      { slug: "icons", title: "Icons", status: "ready", summary: "Lucide icon set and sizing." },
    ],
  },
  {
    title: "Data for AI",
    base: "/data",
    description: "Sourcing, labelling and licensing training data.",
    audience: "Research leads at model labs and robotics companies, who need to trust where every clip came from and that it is ready to train on.",
    items: [
      {
        slug: "annotation-review",
        title: "Annotation review",
        status: "ready",
        tag: "Kit",
        summary: "Seven components to build a label review screen: check video and audio labels, settle disagreements, accept, fix or reject.",
        brief: ["Timeline with labelled segments", "Reviewer agreement score", "Accept, fix or reject", "Guidelines beside the work"],
        composedOf: ["review-queue-bar", "annotation-player", "label-timeline", "annotator-votes", "review-decision", "guideline-card", "agreement-meter"],
      },
      { slug: "review-queue-bar", parent: "annotation-review", title: "Review queue bar", status: "ready", summary: "Position in the queue, progress by outcome, requeue and submit." },
      { slug: "annotation-player", parent: "annotation-review", title: "Annotation player", status: "ready", summary: "The clip with labelled boxes, frame stepping and a tinted scrubber." },
      { slug: "label-timeline", parent: "annotation-review", title: "Label timeline", status: "ready", summary: "A track per annotator under the consensus, on one clock." },
      { slug: "annotator-votes", parent: "annotation-review", title: "Annotator votes", status: "ready", summary: "Who said what on a span, how sure they were, who differs." },
      { slug: "review-decision", parent: "annotation-review", title: "Review decision", status: "ready", summary: "Accept, fix or reject from the keyboard, with reasons and undo." },
      { slug: "guideline-card", parent: "annotation-review", title: "Guideline card", status: "ready", summary: "The rule for the label in play, with a do and a don't." },
      { slug: "agreement-meter", parent: "annotation-review", title: "Agreement meter", status: "ready", summary: "Agreement as a ring, bar or badge, with target and kappa." },
      { slug: "dataset-catalog", title: "Dataset catalog", status: "planned", summary: "Browse and buy data by modality and rights.", brief: ["Filters for modality, hours, language, scene", "Licence and consent status on every row", "Provenance link per asset", "Inline preview of a sample clip"] },
      { slug: "pipeline-run", title: "Pipeline run", status: "planned", summary: "See data move from raw to training-ready.", brief: ["Stages: ingest, de-identify, annotate, QA", "Counts and pass rate per stage", "Flagged items with reasons", "Re-run one stage"] },
      { slug: "provenance-trail", title: "Provenance and licence trail", status: "planned", summary: "Prove where data came from, for legal teams.", brief: ["Supplier, consent version and terms", "Every transformation, in order", "Who accessed what, when", "Export for a buyer's lawyers"] },
    ],
  },
  {
    title: "Private AI and deployment",
    base: "/private-ai",
    description: "Running and tuning models inside the client's walls.",
    audience: "CIOs and security leads in regulated industries, who need to see where the model runs, who can reach it and what it costs.",
    items: [
      { slug: "deployment-console", title: "Deployment console", status: "planned", summary: "Where each model runs and whether it is healthy.", brief: ["Location: your cloud, region or on-premises", "Encryption and attestation status", "Versions, traffic and rollback", "Live logs and errors"] },
      { slug: "fine-tune-job", title: "Fine-tune job", status: "planned", summary: "Teach a model the client's own data.", brief: ["Dataset, base model and settings", "Training curve while it runs", "Scores before and after", "Promote to production"] },
      { slug: "model-catalog", title: "Model catalog and playground", status: "planned", summary: "Pick and compare models.", brief: ["Size, licence and where it may run", "Side-by-side answers", "Cost and speed per model", "Copy as API call"] },
      { slug: "security-access", title: "Security and access", status: "planned", summary: "The page a security reviewer opens first.", brief: ["Single sign-on and roles", "Data residency and key management", "Certifications with dates", "Audit log export"] },
    ],
  },
  {
    title: "Testing and monitoring",
    base: "/evals",
    description: "Knowing the AI works, before and after launch.",
    audience: "Engineering and AI platform leads, who want regressions caught, every step explained and spend kept in check.",
    items: [
      { slug: "eval-results", title: "Evaluation results", status: "planned", summary: "Did the new version get better or worse?", brief: ["Scores per test set and version", "Regressions marked", "Drill into one failing example", "Compare two runs"] },
      { slug: "trace-view", title: "Trace view", status: "planned", summary: "Every step an AI took, with time and cost.", brief: ["Nested steps and tool calls", "Latency and cost per step", "Inputs and outputs per step", "Jump to the slow or failed step"] },
      { slug: "usage-cost", title: "Usage and cost", status: "planned", summary: "Spend by model, team and feature.", brief: ["Spend against limits", "Breakdown by model", "Trend and forecast", "Alerts"] },
    ],
  },
  {
    title: "Agents and decisions",
    base: "/agents",
    description: "AI that does work and helps leaders decide.",
    audience: "Executives and operators, who need reasoning, sources and impact in business terms, with a person approving what matters.",
    items: [
      { slug: "what-if-planner", title: "What-if planner", status: "planned", summary: "Change a driver and see what happens.", brief: ["Drivers as sliders or inputs", "Baseline against scenario", "The chain of causes, in words", "Save and compare scenarios"] },
      { slug: "executive-brief", title: "Executive brief", status: "planned", summary: "What changed, why, and what to do.", brief: ["AI-written summary at the top", "Key figures with their change", "Likely causes", "Recommended actions with owners"] },
      { slug: "answer-with-sources", title: "Answer with sources", status: "planned", summary: "An answer leaders can check.", brief: ["Inline citations", "Source panel with the passage highlighted", "Confidence or coverage", "Share or export"] },
      { slug: "document-review", title: "Document review grid", status: "planned", summary: "Ask the same questions of many documents.", brief: ["Rows of documents, columns of questions", "Filled cells with citations", "Flags for risk", "Bulk export"] },
      { slug: "agent-builder", title: "Agent builder", status: "planned", summary: "Set up an agent without code.", brief: ["Instructions, tools and knowledge", "Guardrails", "Test chat beside the setup", "Versions and publish"] },
      { slug: "agent-run", title: "Agent run", status: "planned", summary: "Watch an agent work, step by step.", brief: ["Live steps and tool calls", "Short reasoning per step", "Time and cost", "Pause, stop or take over"] },
      { slug: "human-approval", title: "Human approval", status: "planned", summary: "A person signs off before the AI acts.", brief: ["Proposed action and evidence", "Confidence", "Approve, edit or reject", "Recorded for audit"] },
      { slug: "workflow-canvas", title: "Workflow canvas", status: "planned", summary: "Chain data, models, tools and people.", brief: ["Nodes for data, model, tool and human", "Run status on each node", "Branching and retries", "Test one node"] },
      { slug: "workspace-setup", title: "Workspace setup", status: "planned", summary: "First useful result in minutes.", brief: ["Connect data sources", "Set permissions", "Show a first answer early", "Clear progress"] },
    ],
  },
];

export function findNavItem(base: NavSection["base"], slug: string) {
  return NAVIGATION.find((s) => s.base === base)?.items.find((i) => i.slug === slug);
}

/** The four AI layers, in order (everything except Foundations). */
export function layerSections() {
  return NAVIGATION.filter((s) => s.base !== "/foundations");
}

export function findLayer(id: string) {
  return layerSections().find((s) => s.base === `/${id}`);
}

/** Finds a screen by slug across the layers. */
export function findAnyItem(slug: string): { item: NavItem; section: NavSection } | undefined {
  for (const section of layerSections()) {
    const item = section.items.find((i) => i.slug === slug);
    if (item) return { item, section };
  }
  return undefined;
}

export function hrefFor(slug: string): string | undefined {
  const found = findAnyItem(slug);
  return found ? `${found.section.base}/${slug}` : undefined;
}

/** Items that list `slug` in their composedOf. */
export function usedIn(slug: string): { item: NavItem; section: NavSection }[] {
  return layerSections().flatMap((section) => section.items.filter((i) => i.composedOf?.includes(slug)).map((item) => ({ item, section })));
}

/** Top-level items of a section (kits and screens, not the components inside a kit). */
export function topLevel(section: NavSection) {
  return section.items.filter((i) => !i.parent);
}

/** Components inside a kit, in order. */
export function childrenOf(section: NavSection, slug: string) {
  return section.items.filter((i) => i.parent === slug);
}

/** Previous and next: other components of the same kit, or other screens in the layer. */
export function siblingsOf(slug: string) {
  const found = findAnyItem(slug);
  if (!found) return { prev: undefined, next: undefined };
  const items = found.item.parent ? childrenOf(found.section, found.item.parent) : topLevel(found.section);
  const i = items.findIndex((x) => x.slug === slug);
  const wrap = (x?: NavItem) => (x ? { item: x, href: `${found.section.base}/${x.slug}` } : undefined);
  return { prev: wrap(items[i - 1]), next: wrap(items[i + 1]) };
}
