// Verifies that exported code compiles.
// Bundles the component definitions, generates React / Next.js / Tailwind /
// TypeScript exports for many variant + size + state combinations, writes them
// into a scratch project and type-checks everything with tsc --strict.
// Usage: npm run verify:exports
import { build } from "esbuild";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const bundlePath = `${root}/node_modules/.cache/codegen.bundle.mjs`;
execFileSync("node", [`${root}/scripts/gen-sources.mjs`], { stdio: "inherit" });

// Every component's stylesheet loads on every page, so no two may share a class prefix.
const prefixOwner = {};
for (const name of readdirSync(`${root}/src/library`)) {
  const file = `${root}/src/library/${name}/${name}.css`;
  if (!existsSync(file)) continue;
  for (const prefix of new Set(readFileSync(file, "utf8").match(/\.fd[a-z]+/g))) {
    if (prefixOwner[prefix]) {
      console.error(`verify:exports failed: ${name} and ${prefixOwner[prefix]} both style ${prefix}`);
      process.exit(1);
    }
    prefixOwner[prefix] = name;
  }
}


await build({
  stdin: {
    contents: `
      export { ANNOTATION_REVIEW_KIT, PROVENANCE_TRAIL_KIT, DEPLOYMENT_CONSOLE_KIT, SECURITY_ACCESS_KIT, USAGE_COST_KIT, AGENT_RUN_KIT } from "${root}/src/registry/components.ts";
      export { kitCode } from "${root}/src/lib/kit-code.ts";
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

import { mkdirSync, writeFileSync, symlinkSync } from "node:fs";
import { dirname, join } from "node:path";
const mod = await import(bundlePath);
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
// Every kit component: each variant x size x state, with booleans flipped and
// tokens nudged on every other one so overrides are exported too.
for (const D of [...mod.ANNOTATION_REVIEW_KIT, ...mod.PROVENANCE_TRAIL_KIT, ...mod.DEPLOYMENT_CONSOLE_KIT, ...mod.SECURITY_ACCESS_KIT, ...mod.USAGE_COST_KIT, ...mod.AGENT_RUN_KIT]) {
  const states = ["", ...D.axes.states.options.map((o) => o.value)];
  let k = 0;
  for (const v of D.axes.variants.options.map((o) => o.value)) for (const sz of D.axes.sizes.options.map((o) => o.value)) for (const st of states) {
    let cfg = { ...D.defaults, variant: v, size: sz, state: st };
    cfg = { ...cfg, ...(D.onChange?.("size", sz, cfg) ?? {}) };
    if (k % 2) {
      for (const [name, val] of Object.entries(D.defaults)) {
        if (typeof val === "boolean") cfg[name] = !val;
        else if (typeof val === "number") cfg[name] = val + 1;
      }
      if ("accent" in cfg) cfg.accent = "#0f766e";
    }
    emit(D, `${D.slug}-${k++}`, cfg);
  }
}

// Each kit's example screen, for React and Next.js.
for (const [kit, screen, defs] of [
  ["annotation-review", "AnnotationReviewScreen", mod.ANNOTATION_REVIEW_KIT],
  ["provenance-trail", "ProvenanceTrailScreen", mod.PROVENANCE_TRAIL_KIT],
  ["deployment-console", "DeploymentConsoleScreen", mod.DEPLOYMENT_CONSOLE_KIT],
  ["security-access", "SecurityAccessScreen", mod.SECURITY_ACCESS_KIT],
  ["usage-cost", "UsageCostScreen", mod.USAGE_COST_KIT],
  ["agent-run", "AgentRunScreen", mod.AGENT_RUN_KIT],
]) {
  const tabs = mod.kitCode(kit, screen, defs.map((d) => d.slug));
  for (const tab of tabs) for (const f of tab.files) {
    if (!["tsx", "ts"].includes(f.language) && !f.filename.endsWith(".css")) continue;
    write(tab.id === "react" ? `kit-react/${kit}/${f.filename}` : `kit-next/${f.filename}`, f.code);
    n++;
  }
  // The Next.js files import the components from @/components/fluidesigns, which the loop above wrote.
  for (const f of tabs.find((t) => t.id === "next").files) if (f.filename.startsWith("components/") || f.filename.startsWith("app/")) write(f.filename.replace(/^app\//, "app/kit-"), f.code);
}
console.log(`wrote ${n} files`);

execFileSync(join(root, "node_modules/.bin/tsc"), ["-p", out], { stdio: "inherit" });
console.log("verify:exports passed: all generated files type-check");
