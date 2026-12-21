import type { ComponentType } from "react";
import type { CodeTab } from "./types";
import { SOURCES } from "@/generated/sources";
import { Dashboard } from "@/templates/dashboard/dashboard";

/** A full page assembled from library components (see src/templates/<slug>/). */
export interface PageTemplate {
  slug: string;
  name: string;
  description: string;
  Component: ComponentType;
  /** Exported component name and file base inside src/templates/<slug>/. */
  exportName: string;
  /** Library folders the page imports. */
  libraries: string[];
}

export const PAGES: Record<string, PageTemplate> = {
  dashboard: {
    slug: "dashboard",
    name: "Dashboard",
    description:
      "A revenue dashboard assembled entirely from the library: metric cards across the top, a revenue chart and a channel breakdown, and a customer table you can search from the header. Resize it to see the layout reflow.",
    Component: Dashboard,
    exportName: "Dashboard",
    libraries: ["text", "button", "link", "search", "chart", "metric-card", "data-table"],
  },
};

const LIB_FILES: Record<string, string[]> = {
  "data-table": ["data-table.tsx", "types.ts", "data-table.css"],
};

/** Library files a page needs, relative to the library root. */
export function pageLibraryFiles(p: PageTemplate) {
  return p.libraries.flatMap((lib) => (LIB_FILES[lib] ?? [`${lib}.tsx`, "types.ts", `${lib}.css`]).map((f) => `${lib}/${f}`));
}

/** The page's code with library imports pointed at components/fluidesigns. */
export function pageSource(p: PageTemplate) {
  return (SOURCES[`templates/${p.slug}/${p.slug}.tsx`] ?? "").replaceAll('from "@/library/', 'from "@/components/fluidesigns/');
}

export function pageCode(p: PageTemplate): CodeTab[] {
  const tsx = pageSource(p);
  const css = SOURCES[`templates/${p.slug}/${p.slug}.css`] ?? "";
  const lib = pageLibraryFiles(p);
  const lang = (f: string) => (f.endsWith(".css") ? "css" : f.endsWith(".tsx") ? "tsx" : "ts") as "css" | "tsx" | "ts";
  return [
    {
      id: "next",
      label: "Next.js",
      note: "Tested in this Next.js 16 App Router project: the page is a Client Component rendered from a Server Component route. Copy the library folders into components/fluidesigns/.",
      files: [
        {
          filename: `app/${p.slug}/page.tsx`,
          language: "tsx",
          code: `import { ${p.exportName} } from "@/components/${p.slug}/${p.slug}";

export default function Page() {
  return <${p.exportName} />;
}
`,
        },
        { filename: `components/${p.slug}/${p.slug}.tsx`, language: "tsx", code: tsx },
        { filename: `components/${p.slug}/${p.slug}.css`, language: "css", code: css },
        {
          filename: "terminal",
          language: "bash",
          code: `npm install radix-ui lucide-react

# then copy the library files into your project:
${lib.map((f) => `# components/fluidesigns/${f}`).join("\n")}
`,
        },
      ],
    },
    {
      id: "react",
      label: "React",
      note: "The same page for any React 18/19 project. Point the @/components alias at your components folder (or change the imports), and keep the library files under components/fluidesigns/.",
      files: [
        { filename: `${p.slug}/${p.slug}.tsx`, language: "tsx", code: tsx },
        { filename: `${p.slug}/${p.slug}.css`, language: "css", code: css },
        ...lib.map((f) => ({ filename: `fluidesigns/${f}`, language: lang(f), code: SOURCES[f] ?? "" })),
      ],
    },
  ];
}
