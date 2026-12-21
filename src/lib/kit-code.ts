/**
 * Code tabs for a kit's example screen (src/templates/<kit>/): the screen, its
 * layout CSS and sample data, plus every library file the kit uses. Imports of
 * `@/library/…` are rewritten for each target. Type-checked by
 * `npm run verify:exports`.
 */
import { SOURCES } from "@/generated/sources";
import type { CodeFile, CodeTab } from "@/registry/types";

const lang = (f: string): CodeFile["language"] => (f.endsWith(".css") ? "css" : f.endsWith(".tsx") ? "tsx" : "ts");

export function kitCode(kit: string, component: string, parts: string[], dependencies = ["lucide-react"]): CodeTab[] {
  const order = (k: string) => (k.endsWith(".tsx") ? 0 : k.endsWith(".css") ? 1 : 2);
  const tpl = Object.keys(SOURCES)
    .filter((k) => k.startsWith(`templates/${kit}/`))
    .sort((a, b) => order(a) - order(b));
  const lib = Object.keys(SOURCES).filter((k) => parts.some((p) => k.startsWith(`${p}/`)));
  const screenFiles = (root: string) =>
    tpl.map((k) => ({
      filename: k.replace(`templates/${kit}/`, ""),
      language: lang(k),
      code: SOURCES[k].replaceAll("@/library/", root),
    }));
  const libFiles = lib.map((k) => ({ filename: k, language: lang(k), code: SOURCES[k] }));
  return [
    {
      id: "react",
      label: "React",
      note: "The example screen, its sample data and the seven components. Keep the component folders beside the screen. Works in React 18/19 projects whose bundler supports CSS imports.",
      files: [...screenFiles("./"), ...libFiles],
    },
    {
      id: "next",
      label: "Next.js",
      note: "Tested in this Next.js 16 App Router project. The screen is a Client Component; render it from any page.",
      files: [
        {
          filename: `app/${kit}/page.tsx`,
          language: "tsx",
          code: `import { ${component} } from "@/components/${kit}/${tpl.find((k) => k.endsWith(".tsx"))!.split("/").pop()!.replace(".tsx", "")}";

export default function Page() {
  return (
    <main style={{ padding: 24 }}>
      <${component} />
    </main>
  );
}
`,
        },
        ...screenFiles("@/components/fluidesigns/").map((f) => ({ ...f, filename: `components/${kit}/${f.filename}` })),
        {
          filename: "terminal",
          language: "bash",
          code: `npm install ${dependencies.join(" ")}

# then copy the component folders into your project:
${parts.map((p) => `# components/fluidesigns/${p}/`).join("\n")}
`,
        },
      ],
    },
  ];
}
