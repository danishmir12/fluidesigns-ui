# Fluidesigns UI

The Fluidesigns AI screen library: the product screens AI companies need and can't find anywhere else, each one ready to explore, customise and export.

Every **component** works alone: a live playground (variants × sizes × states), a Customise panel bound to its design tokens, and code that follows the chosen setup. A **screen** is an example put together from components. Exports are only offered for formats that are tested (components: React, Next.js, CSS and TypeScript; screens: React and Next.js). The configuration is kept in the URL.

| Route | What is there |
| --- | --- |
| `/` | Home, with its own top bar and no sidebar |
| `/components`, `/components/<slug>` | The gallery of live previews, and a page per component |
| `/screens`, `/screens/<slug>` | The example screens |
| `/category/<data, private-ai, evals, agents>` | The same, by layer of the AI stack |
| `/previews/<slug>` | Scripted demos |
| `/foundations/<slug>` | Colours, type, spacing and the rest ("Design system" in the sidebar) |

| Category | Screens and their components |
| --- | --- |
| **Data for AI** | Annotation review (queue bar, player, label timeline, review decision, guideline card, agreement meter); Provenance and licence trail (licence record, transformation trail, access ledger, evidence pack) |
| **Private AI and deployment** | Deployment console (model placement, trust check, traffic split, live logs); Security and access (sign-on policy, role matrix, residency map, key custody, certification shelf, audit export) |
| **Testing and monitoring** | Usage and cost (spend forecast, spend limit, cost breakdown, spend alerts) |
| **Agents and decisions** | Agent run (run controls, run steps, step reasoning, run meter) |

⌘K / Ctrl+K jumps to anything. The sidebar lists every component alphabetically. Addresses from before the move (`/data/label-timeline`, `/atoms/…`) redirect; see `next.config.ts`.

### Visual rules

Neutral greys on white, hairline borders, weights 400 and 500, and one accent. Colour is for data and status: no tinted icon tiles, tinted status pills or gradients. A status is coloured text or a small mark, a primary button is ink, and only the current thing carries the accent. Library components share this palette through the defaults in their token tables.

The earlier atoms / molecules / pages library (Data Table, Modal, Metric card, Chart and the other atoms, and the Dashboard page) is archived in [`archive/atomic-library`](archive/atomic-library/README.md), with steps to bring a component back.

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
| `npm run verify:exports` | Generates exported code for every kit component's variant × size × state combination (with token overrides) and each kit's example screen, and type-checks all of it with `tsc --strict` |
| `npm run test:e2e` | Drives the running app in Chrome: the composed example (select, accept / fix / reject, auto-advance, submit, shared clock; consent versions, chain check, day range, evidence pack; sign-in check, role changes, map, keys, audit file), each component's variants, sizes, states, zoom and interactions, navigation, previews, code dialog, responsive layout, console errors. Needs `npm start` running and `CHROME_PATH` pointing at Chrome. |

## Project structure

```
src/
  app/                         Routes, as listed above
  library/                     The library itself
    label-timeline/            One kit component (same layout for every one)
      label-timeline.tsx       Component (exported verbatim)
      label-timeline.css       Styles, all values are CSS variables (exported verbatim)
      types.ts                 Public types (exported verbatim)
      definition.tsx           Playground config via kitDefinition(): axes, controls, docs, demo, code
  templates/
    annotation-review/         Example screen composed from the kit, its layout CSS and sample data
                               (exported verbatim on the screen's page; also the playgrounds' sample data)
    provenance-trail/          The same for the Provenance and licence trail kit
    deployment-console/        The same for the Deployment console kit
    security-access/           The same for the Security and access kit
    usage-cost/                The same for the Usage and cost kit
    agent-run/                 The same for the Agent run kit, plus the hook that plays its sample run
  registry/
    navigation.ts              The layers, their screens and kits
                               (a kit lists its components in composedOf; each component names its parent)
    components.ts              Map of slug → component definition
    types.ts                   ComponentDefinition, controls, code tabs
  components/
    playground/                Component page: preview, Customise panel, code viewer
    kit/                       Screen page: the example, its code and its components; examples.tsx maps them
    library/                   Page layout, galleries and the live thumbnail cards
    previews/                  Demo player for the /previews page (scripted interactions)
    foundations/               Foundation pages
    nav/                       Breadcrumb and related components
    shell/                     Site frame, sidebar (collapsible, Ctrl/⌘ + \), command palette, footer
  lib/
    tokens.ts                  Documented foundation tokens (mirror of globals.css @theme)
    codegen.ts                 Helpers for code generation
    kit-definition.tsx         Builds a kit component's playground definition from its token tables
    kit-code.ts                Code tabs for a kit's example screen
    demo.ts                    Target helpers for preview demo scripts
archive/
  atomic-library/              The archived atoms / molecules / pages library (not built)
scripts/
  gen-sources.mjs              Copies library sources into src/generated for the code viewer
  verify-exports.mjs           Type-checks generated code
  e2e.mjs                      Browser tests
```

### The variant / size / state system

Every component definition declares three independent axes (`variants`, `sizes`, `states`) plus fine-grained tokens. Each axis is a dropdown in the playground and is either single-select or multi-select (`mode`). Multi-select axes can declare groups (e.g. interaction states that combine vs. system states that are one-at-a-time) and conflicting pairs (e.g. Bordered vs. Borderless); see `src/lib/axis.ts`. Size and variant are presets that set token values; tokens can then be overridden individually. The generated code emits the preset names plus only the tokens that differ from the preset, so it stays minimal.

### Adding a screen

Build a screen type as a kit: its components in `src/library/`, each registered with `parent` set to the kit's slug, and the kit item listing them in `composedOf`. Put an example screen in `src/templates/<kit>/` and register it in `src/components/kit/examples.tsx`. For each component:


1. Create `src/library/<name>/` with `<name>.tsx`, `<name>.css` and `types.ts`. Keep it self-contained (React + `radix-ui` + `lucide-react` only) so it can be exported as-is.
2. Add `definition.tsx` exporting a `ComponentDefinition` (axes, defaults, controls, `Preview`, `getCode`, props, guidelines). Optionally add a `demo` script (steps that click, type, open menus or change the config); the component then plays it on the Previews page. Without one it still appears there as a static preview.
3. Register it in `src/registry/components.ts`, list it in `src/registry/navigation.ts` (the slug must match), and import its CSS in `src/app/layout.tsx`.
   Small components can build their six code tabs with `buildSimpleCode` (`src/lib/atom-codegen.ts`).
4. Run `npm run verify:exports` and `npm run test:e2e`.

## Deployment (Vercel)

The app is a standard Next.js project; Vercel detects it with no configuration.

1. In Vercel, **Add New → Project → Import Git Repository** and pick this repository (Vercel's GitHub app needs access to it).
2. Keep the defaults (Framework: Next.js, Build: `npm run build`, Output: automatic) and deploy.
3. Every push to `main` deploys to production; every other branch / PR gets a preview URL.
4. Optional: add a custom domain, and turn on **Deployment Protection** if the library should only be visible to the team.
