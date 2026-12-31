/**
 * Site structure. The library is one short list of components, each worked on
 * until it is good; there are no categories. The earlier, larger library is in
 * archive/screen-kits.
 *
 * To add a component: build it in src/library/<name>/ (component, types, css,
 * definition.tsx), register its definition in src/registry/components.ts and
 * list it here (the slug must match the definition's).
 */
export interface NavItem {
  slug: string;
  title: string;
  summary: string;
}

/** The components, in the order they are shown. The first one leads the home page. */
export const LIBRARY: NavItem[] = [
  { slug: "video-annotation", title: "Video annotation", summary: "Draw boxes on real footage and follow things through it." },
  { slug: "label-timeline", title: "Video label timeline", summary: "What happens in a clip, under its own frames." },
  { slug: "call-timeline", title: "Call label timeline", summary: "What happened in a support call, word by word." },
  { slug: "agreement-meter", title: "Agreement meter", summary: "How often people gave the same answer, and who said what where they differ." },
  { slug: "transformation-trail", title: "Transformation trail", summary: "Every step done to a dataset, what was taken out and what is left." },
  { slug: "dataset-table", title: "Dataset table", summary: "Every dataset, what is left to do and who is doing it." },
  { slug: "data-table", title: "Data table", summary: "Orders, customers and other plain data, with rows that open in the list." },
  { slug: "audit-log", title: "Audit log", summary: "Who changed what, and the few changes someone should check." },
  { slug: "access-table", title: "Access table", summary: "Who can get in, how they sign in and what they can open." },
  { slug: "sign-in-rules", title: "Sign-in rules", summary: "How people have to sign in, and who doesn't yet." },
  { slug: "deployment-console", title: "Deployment console", summary: "The models that are running, and which version gets the traffic." },
  { slug: "model-catalog", title: "Model catalog", summary: "Every model a team can use, with its price and speed." },
  { slug: "model-playground", title: "Model playground", summary: "One question for a few models, and their answers beside each other." },
  { slug: "usage-cost", title: "Usage and cost", summary: "What a month of requests costs, and what the money went to." },
  { slug: "chat-interface", title: "Chat interface", summary: "Ask about your own data, and see where each answer comes from." },
  { slug: "document-review-grid", title: "Document review grid", summary: "The same questions for a pile of documents, and the answers someone should check." },
  { slug: "agent-builder", title: "Agent builder", summary: "What an agent does, step by step, and where it asks someone first." },
  { slug: "agent-run", title: "Agent run", summary: "What an agent did, and the step it needs your answer for." },
];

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
