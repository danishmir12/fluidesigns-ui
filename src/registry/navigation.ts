/**
 * Site structure. The library is a short list of components and a few whole
 * screens, each worked on until it is good; there are no categories. The
 * earlier, larger library is in archive/screen-kits.
 *
 * To add a component or a screen: build it in src/library/<name>/ (component, types, css,
 * definition.tsx), register its definition in src/registry/components.ts and
 * list it here (the slug must match the definition's).
 */
export interface NavItem {
  slug: string;
  title: string;
  summary: string;
}

/** The components, in the order they are shown. The first one leads the home page. */
export const PARTS: NavItem[] = [
  { slug: "video-annotation", title: "Video annotation", summary: "Draw boxes on real footage and follow things through it." },
  { slug: "label-timeline", title: "Video label timeline", summary: "What happens in a clip, under its own frames." },
  { slug: "call-timeline", title: "Call label timeline", summary: "What happened in a support call, word by word." },
  { slug: "agreement-meter", title: "Agreement meter", summary: "How often people gave the same answer, and who said what where they differ." },
  { slug: "transformation-trail", title: "Transformation trail", summary: "Every step done to a dataset, what was taken out and what is left." },
  { slug: "dataset-table", title: "Dataset table", summary: "Every dataset, what is left to do and who is doing it." },
  { slug: "data-table", title: "Data table", summary: "Orders, customers and other plain data, with rows that open in the list." },
];

/** Whole screens of a product, built and exported the same way as the components. */
export const SCREENS: NavItem[] = [
  { slug: "audit-log", title: "Audit log", summary: "Who changed what, and the few changes someone should check." },
  { slug: "deployment-console", title: "Deployment console", summary: "The models that are running, and which version gets the traffic." },
  { slug: "model-catalog", title: "Model catalog and playground", summary: "Pick models by price and speed, and ask them the same question." },
  { slug: "security-access", title: "Security and access", summary: "Who can get in, how they sign in and what they can open." },
];

/** Everything on the site that has a page, a preview and code. */
export const LIBRARY: NavItem[] = [...PARTS, ...SCREENS];

export const FOUNDATIONS: NavItem[] = [
  { slug: "colours", title: "Colours", summary: "Neutrals, accent and status colours." },
  { slug: "typography", title: "Typography", summary: "Type scale, weights and usage." },
  { slug: "spacing", title: "Spacing", summary: "4px-based spacing scale." },
  { slug: "radius", title: "Border radius", summary: "Corner radius scale." },
  { slug: "shadows", title: "Shadows", summary: "Elevation levels." },
  { slug: "icons", title: "Icons", summary: "Lucide icon set and sizing." },
];

export const findComponent = (slug: string) => LIBRARY.find((i) => i.slug === slug);
export const findFoundation = (slug: string) => FOUNDATIONS.find((i) => i.slug === slug);
export const hrefFor = (slug: string) => `/components/${slug}`;
