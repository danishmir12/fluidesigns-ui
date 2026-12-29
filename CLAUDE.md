# Working on Fluidesigns UI

Read README.md for structure. Key rules:

- Library components live in `src/library/<name>/`. `<name>.tsx`, `<name>.css` and `types.ts` are exported to users verbatim: keep them free of app imports (`@/…`), Tailwind classes and playground-only code. Only `react`, `radix-ui` and `lucide-react` are allowed dependencies there.
- All visual values go through tokens → CSS custom properties. Add a new visual option by adding a token to the component's `*Tokens` type, its base/size/variant tables, the `…TokensToStyle` mapper, the CSS, and a control in `definition.tsx`.
- Everything in the library shares one look: read `docs/library-style.md` before designing or changing a component, and compare it with the live ones side by side. `npm run test:e2e` checks the shared frame, text and buttons.
- Variants, sizes and states must stay independent. New variant = new entry in the `…_VARIANTS` table + axis option; don't fork the component.
- Platform UI uses the Tailwind theme in `src/app/globals.css`; mirror token changes in `src/lib/tokens.ts`.
- Never claim an export format works for a framework unless it is tested. After changing a component or a code generator, run: `npm run lint`, `npm run build`, `npm run verify:exports`, and `npm run test:e2e` (with `npm start` running).
- Preserve existing behaviour unless the change request says otherwise.
