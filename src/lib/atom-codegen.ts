/**
 * Shared code-export builder for the smaller library components (atoms and
 * small molecules). Each definition describes its usage snippet, static HTML,
 * Tailwind markup and typed config; this turns that into the six code tabs the
 * playground shows. Files ending in .tsx / .ts are type-checked by
 * `npm run verify:exports`.
 */
import { SOURCES } from "@/generated/sources";
import type { CodeTab } from "@/registry/types";

export interface SimpleCodeSpec {
  /** Kebab-case base name for the example file, e.g. "button-example". */
  file: string;
  /** Name of the generated example component, e.g. "ButtonExample". */
  component: string;
  /** Library files the example needs, relative to the library root, e.g. "button/button.tsx". */
  libFiles: string[];
  /** Import lines. `{lib}` is replaced with the import root (e.g. "." or "@/components/fluidesigns"). */
  imports: string;
  /** Statements inside the component before `return` (hooks, handlers). */
  hooks?: string;
  /** JSX returned by the example (no trailing newline). */
  jsx: string;
  /** Markup placed inside <body> of the HTML export. */
  html: string;
  /** Optional inline script for the HTML export. */
  htmlScript?: string;
  /** Generated theme stylesheet holding every playground value. */
  theme: string;
  /** Static Tailwind JSX for the current configuration. */
  tailwind: string;
  /** TypeScript config file. `{lib}` is replaced with "@/components/fluidesigns". */
  typed: string;
  dependencies: string[];
  /** Short note shown on the React tab. */
  reactNote?: string;
  htmlNote?: string;
}

const indent = (code: string, pad: string) =>
  code
    .split("\n")
    .map((l) => (l.trim() ? pad + l : l))
    .join("\n");

function usageFile(s: SimpleCodeSpec, lib: string) {
  return `"use client";

${s.imports.replaceAll("{lib}", lib)}

export function ${s.component}() {
${s.hooks ? indent(s.hooks, "  ") + "\n\n" : ""}  return (
${indent(s.jsx, "    ")}
  );
}
`;
}

function cssFiles(s: SimpleCodeSpec) {
  return s.libFiles.filter((f) => f.endsWith(".css"));
}

function htmlFile(s: SimpleCodeSpec) {
  const links = cssFiles(s)
    .map((f) => `  <link rel="stylesheet" href="${f.split("/").pop()}" />`)
    .join("\n");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${s.component}</title>
${links}
  <link rel="stylesheet" href="fluidesigns-theme.css" />
</head>
<body style="font-family: system-ui, sans-serif; margin: 40px">
${indent(s.html, "  ")}
${s.htmlScript ? `\n  <script>\n${indent(s.htmlScript, "    ")}\n  </script>\n` : ""}</body>
</html>
`;
}

export function buildSimpleCode(s: SimpleCodeSpec): CodeTab[] {
  const src = (f: string) => SOURCES[f] ?? "";
  const lang = (f: string) => (f.endsWith(".css") ? "css" : f.endsWith(".tsx") ? "tsx" : "ts") as "css" | "tsx" | "ts";
  const libFiles = s.libFiles.map((f) => ({ filename: f, language: lang(f), code: src(f) }));
  const types = s.libFiles.filter((f) => f.endsWith("types.ts")).map((f) => ({ filename: f, language: "ts" as const, code: src(f) }));
  return [
    {
      id: "react",
      label: "React",
      note: s.reactNote ?? "Works in React 18/19 projects whose bundler supports CSS imports (Vite, Next.js, Remix).",
      files: [{ filename: `${s.file}.tsx`, language: "tsx", code: usageFile(s, ".") }, ...libFiles],
    },
    {
      id: "next",
      label: "Next.js",
      note: "Tested in this Next.js 16 App Router project. The example is a Client Component; render it from any Server Component page.",
      files: [
        {
          filename: "app/example/page.tsx",
          language: "tsx",
          code: `import { ${s.component} } from "@/components/${s.file}";

export default function ExamplePage() {
  return (
    <main style={{ padding: 32 }}>
      <${s.component} />
    </main>
  );
}
`,
        },
        { filename: `components/${s.file}.tsx`, language: "tsx", code: usageFile(s, "@/components/fluidesigns") },
        {
          filename: "terminal",
          language: "bash",
          code: `npm install ${s.dependencies.join(" ")}

# then copy the library files into your project:
${s.libFiles.map((f) => `# components/fluidesigns/${f}`).join("\n")}
`,
        },
      ],
    },
    {
      id: "html",
      label: "HTML",
      note: s.htmlNote ?? "Plain HTML using the same stylesheet. No framework needed.",
      files: [
        { filename: `${s.file}.html`, language: "html", code: htmlFile(s) },
        { filename: "fluidesigns-theme.css", language: "css", code: s.theme },
      ],
    },
    {
      id: "css",
      label: "CSS",
      note: "The theme file holds every value you set in the playground. The component stylesheet is shared by all instances.",
      files: [{ filename: "fluidesigns-theme.css", language: "css", code: s.theme }, ...libFiles.filter((f) => f.language === "css")],
    },
    {
      id: "tailwind",
      label: "Tailwind",
      note: "Static markup expressed with Tailwind v4 utility classes for this configuration. A visual starting point, not the interactive component.",
      files: [
        {
          filename: `${s.file}-static.tsx`,
          language: "tsx",
          code: `// Static Tailwind CSS markup for the current configuration.
export function ${s.component}Static() {
  return (
${indent(s.tailwind, "    ")}
  );
}
`,
        },
      ],
    },
    {
      id: "typescript",
      label: "TypeScript",
      note: "Prop and token types, plus a typed config object you can reuse.",
      files: [{ filename: `${s.file}-config.ts`, language: "ts", code: s.typed.replaceAll("{lib}", "@/components/fluidesigns") }, ...types],
    },
  ];
}

/** Turns a `…TokensToStyle` result into a theme stylesheet. */
export function themeSheet(title: string, selector: string, vars: Record<string, string | number | undefined>) {
  const body = Object.entries(vars)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join("\n");
  return `/* Fluidesigns ${title} theme generated from the playground. Load after the component stylesheet. */\n${selector} {\n${body}\n}\n`;
}
