# Archived: the atoms / molecules / pages library

Archived on 21 December 2026, when the library switched to the AI screen library
(see `src/registry/navigation.ts`). Nothing here is built, linted or type-checked:
`archive/` is excluded in `tsconfig.json` and `eslint.config.mjs`.

| Folder | What it held |
| --- | --- |
| `library/` | Text, Button, Link, Checkbox, Search, Pagination, Chart (atoms); Data Table, Modal, Metric card (molecules) |
| `templates/dashboard/` | The Dashboard page template |
| `app/atoms`, `app/molecules`, `app/pages` | Their routes |
| `components/pages/page-view.tsx`, `registry/pages.ts` | Page template viewer and its code export |
| `components/nav/level-index.tsx`, `level-route.tsx` | Level index and route helpers |
| `registry/navigation.ts`, `registry/components.ts`, `app/layout.tsx` | The registry and layout as they were, for reference |
| `scripts/e2e.mjs`, `scripts/verify-exports.mjs` | Their browser tests and export checks |

## Bringing a component back

1. Move its folder from `archive/atomic-library/library/<name>` to `src/library/<name>`
   (molecules need the atoms they import, e.g. Metric card needs `chart/`).
2. Register its definition in `src/registry/components.ts`, add a nav item for it
   in `src/registry/navigation.ts`, and import its CSS in `src/app/layout.tsx`.
3. Copy its cases from `scripts/verify-exports.mjs` and `scripts/e2e.mjs` here into
   the live scripts, then run lint, build, `verify:exports` and `test:e2e`.

The last commit with everything live is `d821a60`.
