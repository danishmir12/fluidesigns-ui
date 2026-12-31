# Fluidesigns UI

React components for teams that label data and check the labels. A short list, each one worked on until it is good.

Every component has a live playground (variants × sizes × states), a Customise panel bound to its design tokens, and code that follows the chosen setup. Exports are only offered for formats that are tested (React, Next.js, CSS and TypeScript). The configuration is kept in the URL.

| Component | What it does |
| --- | --- |
| **Video annotation** | Draw boxes on real footage and follow things through it: keyframes, interpolation, filmstrip, undo |
| **Video label timeline** | What happens in a clip, under its own frames. Blocks stay white where people differ, until you settle them |
| **Call label timeline** | The same for a support call, under its words and waveform (exports the same `LabelTimeline` component) |
| **Agreement meter** | How often people gave the same answer, and who said what where they differ |
| **Transformation trail** | Every step done to a dataset, what was taken out and what is left |
| **Dataset table** | Every dataset, how much is labelled and what is left to do. Open one to give out the work, start it or download the labels |
| **Data table** | Plain data such as orders and customers: every dataset, its rows opened right in the list, and one row in full |
| **Audit log** | Who changed what, from where, before and after. The few changes someone should check can be approved or undone |
| **Access table** | Who can get in, how they sign in, what they can open and where they are signed in, for people and keys |
| **Sign-in rules** | How people have to sign in and who doesn't yet. A change says what it does before it is saved |
| **Deployment console** | The models that are running, which version gets the traffic (drag to move it), errors by the hour and the log |
| **Model catalog** | Every model a team can use, by price, speed and what it is good at. Pick up to three to compare |
| **Model playground** | One question for up to three models, their answers beside each other, and one put in use |
| **Usage and cost** | What a month of requests costs by day, what the money went to, and when the limit is reached |
| **Chat interface** | Questions about your own data, and answers that show the sentence they come from |
| **Document review grid** | The same questions for a pile of documents, with the unclear answers marked to check |
| **Agent builder** | What an agent does as a list of plain sentences, tried out before it goes live |
| **Agent run** | What an agent did and why, and the step it needs a yes for |

| Route | What is there |
| --- | --- |
| `/` | Home, with its own top bar and no sidebar |
| `/components`, `/components/<slug>` | The live previews, and a page per component |
| `/previews/<slug>` | Scripted demos |
| `/foundations/<slug>` | Colours, type, spacing and the rest ("Design system" in the sidebar) |

⌘K / Ctrl+K jumps to anything. Older addresses redirect; see `next.config.ts`.

### Visual rules

The site itself is neutral: greys on white, hairline borders, one accent, ink buttons, so the components stand out. It follows affectui.com for structure and cleanness only. Library components keep our own designs, each with the palette in its token tables; don't restyle them to match the site or AffectUI.

The earlier AI screen library (25 more components and six example screens) is archived in [`archive/screen-kits`](archive/screen-kits/README.md). The atoms / molecules / pages library (Data Table, Modal, Metric card, Chart and the other atoms, and the Dashboard page) is archived in [`archive/atomic-library`](archive/atomic-library/README.md), with steps to bring a component back.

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
| `npm run verify:exports` | Generates exported code for every component's variant × size × state combination (with token overrides) and type-checks all of it with `tsc --strict` |
| `npm run test:e2e` | Drives the running app in Chrome: each component's variants, sizes, states and interactions (drawing, keyframes, undo and playback in Video annotation; settling, trimming and zoom in the timelines; checking changes, moving traffic, asking models, saving rules and changing access in the rest), navigation, redirects, previews, code dialog, responsive layout, console errors. Needs `npm start` running and `CHROME_PATH` pointing at Chrome. |

## Project structure

```
src/
  app/                         Routes, as listed above
  library/                     The library itself
    label-timeline/            One component (same layout for every one)
      label-timeline.tsx       Component (exported verbatim)
      label-timeline.css       Styles, all values are CSS variables (exported verbatim)
      types.ts                 Public types (exported verbatim)
      definition.tsx           Playground config via kitDefinition(): axes, controls, docs, demo, code
  registry/
    navigation.ts              The components, in the order shown
    components.ts              Map of slug → component definition
    types.ts                   ComponentDefinition, controls, code tabs
  components/
    playground/                Component page: preview, Customise panel, code viewer
    library/                   Page layout, galleries and the live thumbnail cards
    previews/                  Demo player for the /previews page (scripted interactions)
    foundations/               Foundation pages
    nav/                       Breadcrumb and related components
    shell/                     Site frame, sidebar (collapsible, Ctrl/⌘ + \), command palette, footer
  lib/
    tokens.ts                  Documented foundation tokens (mirror of globals.css @theme)
    codegen.ts                 Helpers for code generation
    kit-definition.tsx         Builds a component's playground definition from its token tables
    *-samples.ts               Playground data (video, annotators, provenance, access, models)
    demo.ts                    Target helpers for preview demo scripts
public/samples/                The warehouse footage in Video annotation (CC BY 4.0, see its README)
archive/
  screen-kits/                 The archived screens and their components (not built)
  atomic-library/              The archived atoms / molecules / pages library (not built)
scripts/
  gen-sources.mjs              Copies library sources into src/generated for the code viewer
  verify-exports.mjs           Type-checks generated code
  e2e.mjs                      Browser tests
```

### The variant / size / state system

Every component definition declares three independent axes (`variants`, `sizes`, `states`) plus fine-grained tokens. Each axis is a dropdown in the playground and is either single-select or multi-select (`mode`). Multi-select axes can declare groups (e.g. interaction states that combine vs. system states that are one-at-a-time) and conflicting pairs (e.g. Bordered vs. Borderless); see `src/lib/axis.ts`. Size and variant are presets that set token values; tokens can then be overridden individually. The generated code emits the preset names plus only the tokens that differ from the preset, so it stays minimal.

### Adding a component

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
