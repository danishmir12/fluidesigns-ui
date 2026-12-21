// Verifies that exported code compiles.
// Bundles the component definitions, generates React / Next.js / Tailwind /
// TypeScript exports for many variant + size + state combinations, writes them
// into a scratch project and type-checks everything with tsc --strict.
// Usage: npm run verify:exports
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const bundlePath = `${root}/node_modules/.cache/codegen.bundle.mjs`;
execFileSync("node", [`${root}/scripts/gen-sources.mjs`], { stdio: "inherit" });


await build({
  stdin: {
    contents: `
      export { dataTableDefinition } from "${root}/src/library/data-table/definition.tsx";
      export { modalDefinition } from "${root}/src/library/modal/definition.tsx";
      export { textDefinition } from "${root}/src/library/text/definition.tsx";
      export { buttonDefinition } from "${root}/src/library/button/definition.tsx";
      export { linkDefinition } from "${root}/src/library/link/definition.tsx";
      export { checkboxDefinition } from "${root}/src/library/checkbox/definition.tsx";
      export { searchDefinition } from "${root}/src/library/search/definition.tsx";
      export { paginationDefinition } from "${root}/src/library/pagination/definition.tsx";
      export { chartDefinition } from "${root}/src/library/chart/definition.tsx";
      export { metricCardDefinition } from "${root}/src/library/metric-card/definition.tsx";
      export { PAGES, pageCode } from "${root}/src/registry/pages.ts";
    `,
    resolveDir: root,
    loader: "ts",
  },
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: bundlePath,
  alias: { "@": `${root}/src` },
  loader: { ".css": "empty" },
  jsx: "automatic",
  external: ["react", "react-dom", "radix-ui", "lucide-react", "react/jsx-runtime"],
  nodePaths: [`${root}/node_modules`],
  logLevel: "warning",
});

import { mkdirSync, writeFileSync, symlinkSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
const mod = await import(bundlePath);
const { dataTableDefinition: T, modalDefinition: M } = mod;
const out = join(root, "node_modules/.cache/export-check");
mkdirSync(out, { recursive: true });
if (!existsSync(join(out, "node_modules"))) symlinkSync(join(root, "node_modules"), join(out, "node_modules"));
writeFileSync(join(out, "tsconfig.json"), JSON.stringify({
  compilerOptions: { target: "ES2022", module: "esnext", moduleResolution: "bundler", jsx: "react-jsx", strict: true, noEmit: true, skipLibCheck: true, lib: ["dom", "dom.iterable", "esnext"], baseUrl: ".", paths: { "@/*": ["./*"] }, types: [] },
  include: ["**/*.ts", "**/*.tsx", "css.d.ts"], exclude: ["node_modules"],
}, null, 2));
writeFileSync(join(out, "css.d.ts"), 'declare module "*.css";\n');
const write = (p, c) => { mkdirSync(dirname(join(out, p)), { recursive: true }); writeFileSync(join(out, p), c); };
let n = 0;
function emit(def, name, cfg) {
  const tabs = def.getCode(cfg);
  for (const tab of tabs) {
    for (const f of tab.files) {
      if (!["tsx", "ts"].includes(f.language)) continue;
      let path;
      if (tab.id === "react") path = `react/${name}/${f.filename}`;
      else if (tab.id === "next") path = `${f.filename.replace(/^app\//, `app/${name}/`).replace(/^components\//, `components/${name}/`)}`;
      else path = `${tab.id}/${name}/${f.filename}`;
      let code = f.code;
      if (tab.id === "next" && f.filename.startsWith("app/")) code = code.replace(/@\/components\/([a-z-]+)/, `@/components/${name}/$1`);
      write(path, code); n++;
    }
  }
  // library files for @/components/fluidesigns/... imports
  for (const f of tabs.find((t) => t.id === "react").files) if (f.filename.includes("/")) write(`components/fluidesigns/${f.filename}`, f.code);
}
// Table: single and stacked variants x sizes x single and combined states.
const tableVariants = ["", "bordered", "borderless", "striped", "minimal", "borderless,striped", "bordered,striped", "minimal,striped"];
const tableStates = ["", ...T.axes.states.options.map((o) => o.value), "hover,selected", "selected,focus,disabled"];
const sizes = T.axes.sizes.options.map((o) => o.value);
let i = 0;
for (const s of tableStates) {
  const v = tableVariants[i % tableVariants.length];
  let cfg = { ...T.defaults, size: sizes[i % sizes.length], state: s, variant: v };
  cfg = { ...cfg, ...(T.onChange?.("size", cfg.size, cfg) ?? {}) };
  cfg = { ...cfg, ...(T.onChange?.("variant", v, cfg) ?? {}) };
  if (i % 2) Object.assign(cfg, { searchable: false, filters: false, expandable: false, rowActions: false, rowButton: false, showRowNumbers: true, roundedHeader: true, dividerColor: "#e5e5e5", pagination: false, hoverBackground: "#eef1fd", scrollHeight: 320, align: "center", showHeader: false });
  emit(T, `table-${i++}`, cfg);
}
// Modal: every variant x single and combined states.
const modalStates = ["", ...M.axes.states.options.map((o) => o.value), "hover,focus", "disabled,error", "focus,success"];
i = 0;
for (const v of M.axes.variants.options.map((o) => o.value)) for (const s of modalStates) {
  const cfg = { ...M.defaults, variant: v, state: s, size: M.axes.sizes.options[i % 5].value };
  if (i % 3 === 0) Object.assign(cfg, { radius: 4, width: 600, showSecondary: false, longContent: true, primaryVariant: "destructive", closeOnBackdrop: false, align: "center", footerAlign: "stretch", showEyebrow: false, showMedia: false, showHint: false, buttonRadius: 999 });
  emit(M, `modal-${i++}`, cfg);
}
// Atoms and small molecules: every variant x size, each with a state, plus token overrides on every other one.
const SMALL = ["textDefinition", "buttonDefinition", "linkDefinition", "checkboxDefinition", "searchDefinition", "paginationDefinition", "chartDefinition", "metricCardDefinition"];
for (const key of SMALL) {
  const D = mod[key];
  const states = ["", ...D.axes.states.options.map((o) => o.value)];
  let k = 0;
  for (const v of D.axes.variants.options.map((o) => o.value)) for (const sz of D.axes.sizes.options.map((o) => o.value)) {
    let cfg = { ...D.defaults, variant: v, size: sz, state: states[k % states.length] };
    cfg = { ...cfg, ...(D.onChange?.("size", sz, cfg) ?? {}) };
    if (k % 2) {
      // Flip every boolean option and nudge numeric tokens so overrides are exported too.
      for (const [name, val] of Object.entries(D.defaults)) {
        if (typeof val === "boolean") cfg[name] = !val;
        else if (typeof val === "number" && val > 0 && !["page", "pageCount", "siblingCount"].includes(name)) cfg[name] = val + 1;
      }
    }
    emit(D, `${D.slug}-${k++}`, cfg);
  }
}
// Pages: the Next.js page, its client component and the library files it imports.
for (const page of Object.values(mod.PAGES)) {
  const tabs = mod.pageCode(page);
  for (const f of tabs.find((t) => t.id === "next").files) if (f.language === "tsx" || f.language === "css") { write(f.filename, f.code); n++; }
  for (const f of tabs.find((t) => t.id === "react").files) if (f.filename.startsWith("fluidesigns/")) write(`components/${f.filename}`, f.code);
}
console.log(`wrote ${n} files`);

execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", out], { stdio: "inherit" });
console.log("verify:exports passed: all generated files type-check");
