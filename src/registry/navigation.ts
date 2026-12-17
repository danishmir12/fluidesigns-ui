/**
 * Sidebar navigation. To add a component:
 *   1. Build it in src/library/<name>/ (component, types, css, definition.tsx).
 *   2. Register its definition in src/registry/components.ts.
 *   3. Flip its status here to "ready" (or add a new entry).
 */
export type NavStatus = "ready" | "planned";

export interface NavItem {
  slug: string;
  title: string;
  status: NavStatus;
  summary: string;
  /** Short label shown next to the name, e.g. "WIP" while a component is still being finished. */
  tag?: string;
}

export interface NavSection {
  title: string;
  base: "/foundations" | "/components";
  items: NavItem[];
}

export const NAVIGATION: NavSection[] = [
  {
    title: "Foundations",
    base: "/foundations",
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
    title: "Components",
    base: "/components",
    items: [
      { slug: "data-tables", title: "Data Tables", status: "ready", summary: "Sortable, filterable, selectable tables." },
      { slug: "modals", title: "Modals / Dialogs", status: "ready", summary: "Blocking dialogs for decisions and input.", tag: "WIP" },
      { slug: "buttons", title: "Buttons", status: "planned", summary: "Primary, secondary, ghost and destructive actions." },
      { slug: "inputs", title: "Input Fields", status: "planned", summary: "Text inputs with labels, hints and validation." },
      { slug: "dropdowns", title: "Dropdowns", status: "planned", summary: "Menus and select lists." },
      { slug: "tabs", title: "Tabs", status: "planned", summary: "Switch between related views." },
      { slug: "cards", title: "Cards", status: "planned", summary: "Grouped content surfaces." },
      { slug: "alerts", title: "Alerts", status: "planned", summary: "Inline status messages." },
      { slug: "toasts", title: "Toasts", status: "planned", summary: "Transient, non-blocking notifications." },
      { slug: "tooltips", title: "Tooltips", status: "planned", summary: "Short labels on hover and focus." },
    ],
  },
];

export function findNavItem(base: NavSection["base"], slug: string) {
  return NAVIGATION.find((s) => s.base === base)?.items.find((i) => i.slug === slug);
}
