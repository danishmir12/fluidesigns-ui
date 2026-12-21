/**
 * Site structure, following atomic design:
 *   Atoms      the smallest pieces (text, button, checkbox, chart…)
 *   Molecules  components built from atoms (data table, modal, metric card)
 *   Pages      full screens built from molecules and atoms (dashboard)
 *
 * To add a component:
 *   1. Build it in src/library/<name>/ (component, types, css, definition.tsx).
 *   2. Register its definition in src/registry/components.ts.
 *   3. Add it here under its level with status "ready", and list what it's built from in `composedOf`.
 */
export type NavStatus = "ready" | "planned";

export type Level = "atoms" | "molecules" | "pages";

export interface NavItem {
  slug: string;
  title: string;
  status: NavStatus;
  summary: string;
  /** Short label shown next to the name, e.g. "WIP" while a component is still being finished. */
  tag?: string;
  /** Slugs of the atoms and molecules this item is built from. */
  composedOf?: string[];
}

export interface NavSection {
  title: string;
  base: "/foundations" | "/atoms" | "/molecules" | "/pages";
  /** One line on what lives at this level. */
  description: string;
  items: NavItem[];
}

export const LEVELS: Level[] = ["atoms", "molecules", "pages"];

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
    title: "Atoms",
    base: "/atoms",
    description: "The smallest building blocks. Each one does a single job and can't be broken down further.",
    items: [
      { slug: "text", title: "Text", status: "ready", summary: "Every role in the type scale, with tones and skeletons." },
      { slug: "buttons", title: "Buttons", status: "ready", summary: "Primary, secondary, soft, ghost and destructive actions." },
      { slug: "links", title: "Links", status: "ready", summary: "Inline, subtle, standalone and external links." },
      { slug: "checkboxes", title: "Checkboxes", status: "ready", summary: "Checked, indeterminate and error states." },
      { slug: "search", title: "Search field", status: "ready", summary: "Search with clear, shortcut hint and loading." },
      { slug: "pagination", title: "Pagination", status: "ready", summary: "Numbered, compact and simple pagers." },
      { slug: "charts", title: "Charts", status: "ready", summary: "Line, area and bar charts, down to sparklines." },
      { slug: "inputs", title: "Input Fields", status: "planned", summary: "Text inputs with labels, hints and validation." },
      { slug: "dropdowns", title: "Dropdowns", status: "planned", summary: "Menus and select lists." },
      { slug: "tooltips", title: "Tooltips", status: "planned", summary: "Short labels on hover and focus." },
    ],
  },
  {
    title: "Molecules",
    base: "/molecules",
    description: "Components assembled from atoms that work together as one unit.",
    items: [
      {
        slug: "data-tables",
        title: "Data Tables",
        status: "ready",
        summary: "Sortable, filterable, selectable tables.",
        composedOf: ["text", "buttons", "checkboxes", "search", "pagination", "charts"],
      },
      {
        slug: "modals",
        title: "Modals / Dialogs",
        status: "ready",
        summary: "Blocking dialogs for decisions and input.",
        tag: "WIP",
        composedOf: ["text", "buttons"],
      },
      {
        slug: "metric-cards",
        title: "Metric cards",
        status: "ready",
        summary: "A number, its change and its trend.",
        composedOf: ["text", "charts"],
      },
      { slug: "tabs", title: "Tabs", status: "planned", summary: "Switch between related views.", composedOf: ["text", "buttons"] },
      { slug: "cards", title: "Cards", status: "planned", summary: "Grouped content surfaces.", composedOf: ["text", "buttons", "links"] },
      { slug: "alerts", title: "Alerts", status: "planned", summary: "Inline status messages.", composedOf: ["text", "buttons", "links"] },
      { slug: "toasts", title: "Toasts", status: "planned", summary: "Transient, non-blocking notifications.", composedOf: ["text", "buttons"] },
    ],
  },
  {
    title: "Pages",
    base: "/pages",
    description: "Full screens assembled from molecules and atoms, ready to adapt.",
    items: [
      {
        slug: "dashboard",
        title: "Dashboard",
        status: "ready",
        summary: "Metric cards, a revenue chart and a customer table on one screen.",
        composedOf: ["metric-cards", "data-tables", "charts", "search", "buttons", "links", "text"],
      },
      {
        slug: "settings",
        title: "Settings",
        status: "planned",
        summary: "Account and billing settings with forms and confirmation dialogs.",
        composedOf: ["modals", "tabs", "inputs", "checkboxes", "buttons"],
      },
      {
        slug: "customer-detail",
        title: "Customer detail",
        status: "planned",
        summary: "One customer: their plan, usage chart and invoices.",
        composedOf: ["metric-cards", "charts", "data-tables", "tabs", "links"],
      },
    ],
  },
];

export function findNavItem(base: NavSection["base"], slug: string) {
  return NAVIGATION.find((s) => s.base === base)?.items.find((i) => i.slug === slug);
}

/** Atom, molecule and page sections, in order. */
export function levelSections() {
  return NAVIGATION.filter((s) => s.base !== "/foundations");
}

/** Finds a component or page by slug across the atoms, molecules and pages. */
export function findAnyItem(slug: string): { item: NavItem; section: NavSection } | undefined {
  for (const section of levelSections()) {
    const item = section.items.find((i) => i.slug === slug);
    if (item) return { item, section };
  }
  return undefined;
}

export function hrefFor(slug: string): string | undefined {
  const found = findAnyItem(slug);
  return found ? `${found.section.base}/${slug}` : undefined;
}

/** Molecules and pages that list `slug` in their composedOf. */
export function usedIn(slug: string): { item: NavItem; section: NavSection }[] {
  return levelSections().flatMap((section) => section.items.filter((i) => i.composedOf?.includes(slug)).map((item) => ({ item, section })));
}

/** Previous and next ready items within the same level, for page-to-page navigation. */
export function siblingsOf(slug: string) {
  const found = findAnyItem(slug);
  if (!found) return { prev: undefined, next: undefined };
  const ready = found.section.items.filter((i) => i.status === "ready" || i.slug === slug);
  const i = ready.findIndex((x) => x.slug === slug);
  const wrap = (x?: NavItem) => (x ? { item: x, href: `${found.section.base}/${x.slug}` } : undefined);
  return { prev: wrap(ready[i - 1]), next: wrap(ready[i + 1]) };
}
