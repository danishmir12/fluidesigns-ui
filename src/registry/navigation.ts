/**
 * Site structure: the AI screen library, grouped by the four layers of the AI
 * stack. Only built screens are listed; a layer with nothing in it yet is hidden
 * everywhere on the site (see layerSections).
 *
 * Routes: /components and /screens list everything, /components/<slug> is one
 * component, /screens/<slug> is one screen type, /category/<layer> is one layer.
 * Always link with hrefFor(slug).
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
 * register its definition in src/registry/components.ts, and list it here
 * (the slug must match the definition's).
 *
 * The earlier atoms / molecules / pages library is kept in archive/atomic-library.
 */
export type LayerBase = "/category/data" | "/category/private-ai" | "/category/evals" | "/category/agents";

export interface NavItem {
  slug: string;
  title: string;
  summary: string;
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

export const NAVIGATION: NavSection[] = [
  {
    title: "Foundations",
    base: "/foundations",
    description: "Colour, type, spacing and the other values every component is made of.",
    items: [
      { slug: "colours", title: "Colours", summary: "Neutrals, accent and status colours." },
      { slug: "typography", title: "Typography", summary: "Type scale, weights and usage." },
      { slug: "spacing", title: "Spacing", summary: "4px-based spacing scale." },
      { slug: "radius", title: "Border radius", summary: "Corner radius scale." },
      { slug: "shadows", title: "Shadows", summary: "Elevation levels." },
      { slug: "icons", title: "Icons", summary: "Lucide icon set and sizing." },
    ],
  },
  {
    title: "Data for AI",
    base: "/category/data",
    description: "Sourcing, labelling and licensing training data.",
    audience: "Research leads at model labs and robotics companies, who need to trust where every clip came from and that it is ready to train on.",
    items: [
      {
        slug: "annotation-review",
        title: "Annotation review",
        summary: "Six components to build a label review screen: check video and audio labels, settle disagreements, accept, fix or reject.",
        composedOf: ["review-queue-bar", "annotation-player", "label-timeline", "review-decision", "guideline-card", "agreement-meter"],
      },
      { slug: "review-queue-bar", parent: "annotation-review", title: "Review queue bar", summary: "Position in the queue, progress by outcome, requeue and submit." },
      { slug: "annotation-player", parent: "annotation-review", title: "Annotation player", summary: "The clip with labelled boxes, frame stepping and a tinted scrubber." },
      { slug: "label-timeline", parent: "annotation-review", title: "Label timeline", summary: "A track per annotator under the consensus, on one clock." },
      { slug: "review-decision", parent: "annotation-review", title: "Review decision", summary: "Accept, fix or reject one span, with reasons and undo." },
      { slug: "guideline-card", parent: "annotation-review", title: "Guideline card", summary: "The rule for the label in play, with a do and a don't." },
      { slug: "agreement-meter", parent: "annotation-review", title: "Agreement meter", summary: "Agreement as a ring, bar or badge, with target and kappa." },
      {
        slug: "provenance-trail",
        title: "Provenance and licence trail",
        summary: "Four components that prove where data came from: the licence and consent behind it, what was done to it, who opened it, and a pack for the lawyers.",
        composedOf: ["licence-record", "transformation-trail", "access-ledger", "evidence-pack"],
      },
      { slug: "licence-record", parent: "provenance-trail", title: "Licence record", summary: "Supplier, consent versions and terms, with what changed between them." },
      { slug: "transformation-trail", parent: "provenance-trail", title: "Transformation trail", summary: "Every step in order, on a band that narrows as clips are removed." },
      { slug: "access-ledger", parent: "provenance-trail", title: "Access ledger", summary: "Who opened what, when and why, with a day range you can drag." },
      { slug: "evidence-pack", parent: "provenance-trail", title: "Evidence pack", summary: "Builds the export for a buyer's lawyers, with a live cover page." },
    ],
  },
  {
    title: "Private AI and deployment",
    base: "/category/private-ai",
    description: "Running and tuning models inside the client's walls.",
    audience: "CIOs and security leads in regulated industries, who need to see where the model runs, who can reach it and what it costs.",
    items: [
      {
        slug: "deployment-console",
        title: "Deployment console",
        summary: "Four components that show where each model runs and whether it is healthy: a floor plan, proof of the build, versions and traffic, and live logs.",
        composedOf: ["model-placement", "trust-check", "traffic-split", "live-logs"],
      },
      { slug: "model-placement", parent: "deployment-console", title: "Model placement", summary: "A floor plan of your walls, the models inside and what sits outside." },
      { slug: "trust-check", parent: "deployment-console", title: "Trust check", summary: "Proof the machine runs the build you approved, and where data is encrypted." },
      { slug: "traffic-split", parent: "deployment-console", title: "Traffic split", summary: "Versions with their share of traffic. Drag to move it, roll back in two clicks." },
      { slug: "live-logs", parent: "deployment-console", title: "Live logs", summary: "Lines as they arrive, on demand, with repeated errors gathered together." },
      {
        slug: "security-access",
        title: "Security and access",
        summary: "Six components for the page a security reviewer opens first: who gets in, what they may do, where data lives, who holds the keys, and the proof.",
        composedOf: ["sign-on-policy", "role-matrix", "residency-map", "key-custody", "certification-shelf", "audit-export"],
      },
      { slug: "sign-on-policy", parent: "security-access", title: "Sign-on policy", summary: "Type an email to see how that person gets in, and as what." },
      { slug: "role-matrix", parent: "security-access", title: "Role matrix", summary: "What each role may do, with a count of who a change touches." },
      { slug: "residency-map", parent: "security-access", title: "Residency map", summary: "Where data lives and is backed up, on a dotted map." },
      { slug: "key-custody", parent: "security-access", title: "Key custody", summary: "Who holds each key, when it is due, rotate or cut access." },
      { slug: "certification-shelf", parent: "security-access", title: "Certification shelf", summary: "Audit periods on one time axis, with scope and auditor." },
      { slug: "audit-export", parent: "security-access", title: "Audit export", summary: "Pick a period and events, see the real file, export it." },
    ],
  },
  {
    title: "Testing and monitoring",
    base: "/category/evals",
    description: "Knowing the AI works, before and after launch.",
    audience: "Engineering and AI platform leads, who want regressions caught, every step explained and spend kept in check.",
    items: [
      {
        slug: "usage-cost",
        title: "Usage and cost",
        summary: "Four components to keep AI spend in check: where the month is heading, the limit, what the money goes on, and who hears about it.",
        composedOf: ["spend-forecast", "spend-limit", "cost-breakdown", "spend-alerts"],
      },
      { slug: "spend-forecast", parent: "usage-cost", title: "Spend forecast", summary: "The month so far, where it is heading, and the days that stood out." },
      { slug: "spend-limit", parent: "usage-cost", title: "Spend limit", summary: "Spend against a limit you can drag, with the day you will reach it." },
      { slug: "cost-breakdown", parent: "usage-cost", title: "Cost breakdown", summary: "Cost by model, team or feature, set against the requests behind it." },
      { slug: "spend-alerts", parent: "usage-cost", title: "Spend alerts", summary: "Alert points you place on the budget, and the alerts that have fired." },
    ],
  },
  {
    title: "Agents and decisions",
    base: "/category/agents",
    description: "AI that does work and helps leaders decide.",
    audience: "Executives and operators, who need reasoning, sources and impact in business terms, with a person approving what matters.",
    items: [
      {
        slug: "agent-run",
        title: "Agent run",
        summary: "Four components to watch an agent work: who has control, each step and the tools it used, why it did that, and what it cost.",
        composedOf: ["run-controls", "run-steps", "step-reasoning", "run-meter"],
      },
      { slug: "run-controls", parent: "agent-run", title: "Run controls", summary: "Pause, stop or take over, and hand back with a note." },
      { slug: "run-steps", parent: "agent-run", title: "Run steps", summary: "Each step and its tool calls, on a thread that loops where the agent tried again." },
      { slug: "step-reasoning", parent: "agent-run", title: "Step reasoning", summary: "Why it did that, with the words it relied on and the options it turned down." },
      { slug: "run-meter", parent: "agent-run", title: "Run meter", summary: "Time and cost joined step by step, with a limit you can change." },
    ],
  },
];

export function findNavItem(base: NavSection["base"], slug: string) {
  return NAVIGATION.find((s) => s.base === base)?.items.find((i) => i.slug === slug);
}

/** The AI layers that have something built, in order (everything except Foundations). */
export function layerSections() {
  return NAVIGATION.filter((s) => s.base !== "/foundations" && s.items.length > 0);
}

export function findLayer(id: string) {
  return layerSections().find((s) => s.base === `/category/${id}`);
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
  if (!found) return undefined;
  return found.item.parent ? `/components/${slug}` : `/screens/${slug}`;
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
  const wrap = (x?: NavItem) => (x ? { item: x, href: hrefFor(x.slug)! } : undefined);
  return { prev: wrap(items[i - 1]), next: wrap(items[i + 1]) };
}

/** Every component on the site, in navigation order. */
export function allComponents() {
  return layerSections().flatMap((section) => section.items.filter((i) => i.parent).map((item) => ({ item, section })));
}

/** Every screen type on the site, in navigation order. */
export function allScreens() {
  return layerSections().flatMap((section) => topLevel(section).map((item) => ({ item, section })));
}

/** Last part of a category's path, e.g. "private-ai". */
export const categoryId = (base: NavSection["base"]) => base.split("/").pop()!;
