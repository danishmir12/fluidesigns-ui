# Fluidesigns UI

The Fluidesigns component library: an internal platform to explore, customise and export production-ready UI components.

Each component has a live playground (variants × sizes × states), a control panel bound to its design tokens, and code export to **React, Next.js, HTML, CSS, Tailwind and TypeScript** that reflects the selected configuration. Configurations are encoded in the URL, so you can share an exact setup with the team.

The site follows atomic design:

| Level | What lives there | Ready |
| --- | --- | --- |
| **Atoms** (`/atoms`) | Single-purpose pieces | Text, Button, Link, Checkbox, Search field, Pagination, Chart |
| **Molecules** (`/molecules`) | Components built from atoms | Data Table, Modal / Dialog (WIP), Metric card |
| **Pages** (`/pages`) | Full screens built from molecules and atoms | Dashboard |

Every item lists what it's **built from** and where it's **used in**, so you can move up and down the levels. `/` is the overview of all three levels; ⌘K / Ctrl+K jumps to anything. The platform UI is a dark, blue-tinted theme; the library components ship their own light theme and are shown on a light stage.

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind CSS v4 (platform UI) · Radix UI primitives · Lucide icons · Shiki (code highlighting)

Library components do **not** depend on Tailwind: each one ships a plain CSS file driven by CSS custom properties, so exported code works in any React project.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build (also regenerates `src/generated/sources.ts`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run verify:exports` | Generates exported code for ~57 variant/size/state combinations and type-checks all of it with `tsc --strict` |
| `npm run test:e2e` | Drives the running app in Chrome: sorting, filtering, selection, keyboard, pagination, modal open/close, focus trap, Escape, code tabs, copy, responsive layout, console errors. Needs `npm start` running and `CHROME_PATH` pointing at Chrome. |

## Project structure

```
src/
  app/                         Routes: / (overview), /atoms, /molecules, /pages (level indexes) and their /[slug] pages,
                               /previews/[slug] (one tab per ready component), /foundations/[slug] (not in the sidebar).
                               Old /components/[slug] links redirect (next.config.ts).
  library/                     The component library itself
    data-table/
      data-table.tsx           Component (exported verbatim)
      data-table.css           Styles, all values are CSS variables (exported verbatim)
      types.ts                 Public types (exported verbatim)
      sample-data.tsx          Realistic data for the playground
      definition.tsx           Playground config: axes, controls, docs, code generators
    modal/                     Same shape as data-table
    button/ checkbox/ link/ text/ search/ pagination/ chart/   Atoms, same shape
    metric-card/               Molecule: imports ../chart/chart
  templates/
    dashboard/                 Page template (dashboard.tsx + dashboard.css), composed from src/library
  registry/
    navigation.ts              Levels (atoms / molecules / pages), items, composedOf relations
    pages.ts                   Page templates and their code export
    components.ts              Map of slug → component definition
    types.ts                   ComponentDefinition, controls, code tabs
  components/
    playground/                Generic playground, control panel, code viewer
    previews/                  Demo player for the /previews page (scripted interactions)
    foundations/               Foundation pages
    shell/                     Sidebar (collapsible, Ctrl/⌘ + \) and layout
  lib/
    tokens.ts                  Documented foundation tokens (mirror of globals.css @theme)
    codegen.ts                 Helpers for code generation
    demo.ts                    Target helpers for preview demo scripts
scripts/
  gen-sources.mjs              Copies library sources into src/generated for the code viewer
  verify-exports.mjs           Type-checks generated code
  e2e.mjs                      Browser tests
```

### The variant / size / state system

Every component definition declares three independent axes (`variants`, `sizes`, `states`) plus fine-grained tokens. Each axis is a dropdown in the playground and is either single-select or multi-select (`mode`). Multi-select axes can declare groups (e.g. interaction states that combine vs. system states that are one-at-a-time) and conflicting pairs (e.g. Bordered vs. Borderless); see `src/lib/axis.ts`. Table variants are token deltas, so the component accepts a stack: `variant={["borderless", "striped"]}`. Size and variant are presets that set token values; tokens can then be overridden individually. The generated code emits the preset names plus only the tokens that differ from the preset, so it stays minimal.

### Adding a component

1. Create `src/library/<name>/` with `<name>.tsx`, `<name>.css` and `types.ts`. Keep it self-contained (React + `radix-ui` + `lucide-react` only) so it can be exported as-is.
2. Add `definition.tsx` exporting a `ComponentDefinition` (axes, defaults, controls, `Preview`, `getCode`, props, guidelines). Optionally add a `demo` script (steps that click, type, open menus or change the config); the component then plays it on the Previews page. Without one it still appears there as a static preview.
3. Register it in `src/registry/components.ts`, add it under its level in `src/registry/navigation.ts` with status `ready`, and list its parts in `composedOf`. Import its CSS in `src/app/layout.tsx`.
   Small components can build their six code tabs with `buildSimpleCode` (`src/lib/atom-codegen.ts`).
4. Run `npm run verify:exports` and `npm run test:e2e`.

## Deployment (Vercel)

The app is a standard Next.js project; Vercel detects it with no configuration.

1. In Vercel, **Add New → Project → Import Git Repository** and pick this repository (Vercel's GitHub app needs access to it).
2. Keep the defaults (Framework: Next.js, Build: `npm run build`, Output: automatic) and deploy.
3. Every push to `main` deploys to production; every other branch / PR gets a preview URL.
4. Optional: add a custom domain, and turn on **Deployment Protection** if the library should only be visible to the team.
