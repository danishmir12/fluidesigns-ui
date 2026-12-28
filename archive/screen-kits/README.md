# Archived: the AI screen library

Archived on 28 December 2026, when the library was cut to five components that
are improved one at a time (see `src/registry/navigation.ts`). Nothing here is
built, linted or type-checked: `archive/` is excluded in `tsconfig.json` and
`eslint.config.mjs`.

| Folder | What it held |
| --- | --- |
| `library/` | 25 components: the rest of the six kits, plus `annotation-player`, which `src/library/video-annotation` replaces. Also the earlier `label-timeline`, with a track per annotator, which the example screens use |
| `templates/` | The six example screens and their sample data (Annotation review, Provenance and licence trail, Deployment console, Security and access, Usage and cost, Agent run) |
| `app/screens`, `app/category`, `components/kit`, `lib/kit-code.ts` | The screen and category pages, and the code export for screens |
| `components/run-player.tsx` | Plays the Agent run sample |
| `app/home.tsx`, `app/layout.tsx`, `components/library-index.tsx`, `registry/`, `next.config.ts` | The site as it was, for reference |
| `scripts/e2e.mjs`, `scripts/verify-exports.mjs` | Their browser tests and export checks |

`library/agreement-meter` (a ring and a bar) and `library/transformation-trail`
(a list with a narrowing band) are the earlier versions. The new ones are live in `src/library`; the copies of their sample data in `templates/` are older.

## Bringing a component back

1. Move its folder from `archive/screen-kits/library/<name>` to `src/library/<name>`.
   Its `definition.tsx` reads sample data from `src/lib/<kit>-samples.ts`: copy what it
   needs from `templates/<kit>/sample-data.ts` into a file there.
2. Register its definition in `src/registry/components.ts`, list it in
   `src/registry/navigation.ts`, import its CSS in `src/app/layout.tsx`, and take its
   redirect out of `next.config.ts`.
3. Copy its cases from `scripts/e2e.mjs` here into the live script, then run lint,
   build, `verify:exports` and `test:e2e`.

The last commit with everything live is `6c0b4c4`.
