"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { KEYS, KEYS_OVERDUE, nextFingerprint, TODAY } from "@/lib/security-samples";
import { KEY_CUSTODY_BASE_TOKENS, KEY_CUSTODY_SIZES, KEY_CUSTODY_VARIANTS, KeyCustody, keyCustodyTokensToStyle, resolveKeyCustodyTokens } from "./key-custody";
import type { KeyCustodyStatus, KeyCustodyVariant } from "./types";

export const keyCustodyDefinition = kitDefinition({
  slug: "key-custody",
  name: "Key custody",
  description:
    "Who holds the keys that lock the data, and when each is due for a new one. The teeth of every key are cut from its fingerprint, so rotating it visibly changes the key. Cutting access says first what will stop working.",
  file: "key-custody",
  component: "KeyCustody",
  selector: ".fdkc",
  resolve: resolveKeyCustodyTokens,
  toStyle: keyCustodyTokensToStyle,
  baseTokens: KEY_CUSTODY_BASE_TOKENS,
  sizes: KEY_CUSTODY_SIZES,
  variants: KEY_CUSTODY_VARIANTS,
  defaultVariant: "list",
  readyLabel: "Ready",
  states: [
    { value: "overdue", label: "Rotation overdue", description: "One key is past its date" },
    { value: "loading", label: "Loading", description: "Skeleton while keys are fetched" },
  ],
  stateToProp: (s) => (s === "overdue" ? "ready" : s),
  options: { canRotate: true, canCut: true },
  contentControls: [
    { type: "toggle", key: "canRotate", label: "Rotate", when: (c) => c.variant !== "compact" },
    { type: "toggle", key: "canCut", label: "Cut access", when: (c) => c.variant !== "compact" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "keyWidth", label: "Key width", min: 54, max: 140, unit: "px" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#1f6f5c", "#6d4bb0", "#181d2e"] },
        { type: "color", key: "warnColor", label: "Due soon", swatches: ["#96590c", "#a16207", "#7048e8"] },
        { type: "color", key: "dangerColor", label: "Overdue and cut", swatches: ["#b83a34", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Tinted areas", swatches: SWATCH.surface },
        { type: "color", key: "borderColor", label: "Border", swatches: SWATCH.border },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "compact" ? 400 : 780 }}>
        <KeyCustody
          key={status}
          keys={status === "overdue" ? KEYS_OVERDUE : KEYS}
          asOf={TODAY}
          onRotate={
            c.canRotate
              ? async (key) => {
                  await new Promise((r) => setTimeout(r, 600));
                  return nextFingerprint(key.fingerprint);
                }
              : undefined
          }
          onSuspend={c.canCut ? () => new Promise((r) => setTimeout(r, 400)) : undefined}
          variant={c.variant as KeyCustodyVariant}
          size={c.size}
          status={(status === "overdue" ? "ready" : status) as KeyCustodyStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Rotate a key and watch its teeth change. A round head is held by you, a square one sits in your hardware module, a six-sided one is the vendor&apos;s.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["CustodyKey"],
    data: `const keys: CustodyKey[] = ${ts(status === "overdue" ? KEYS_OVERDUE : KEYS)};`,
    props: {
      keys: raw("keys"),
      asOf: TODAY,
      onRotate: c.canRotate ? raw('async (key) => (await (await fetch(`/api/keys/${key.id}/rotate`, { method: "POST" })).json()).fingerprint') : undefined,
      onSuspend: c.canCut ? raw('async (key, suspended) => { await fetch(`/api/keys/${key.id}`, { method: "PATCH", body: JSON.stringify({ suspended }) }); }') : undefined,
    },
  }),
  reactNote: "Client component. Your data goes in as props; the callbacks can be async.",
  props: [
    { name: "keys", type: "CustodyKey[]", description: "What each key locks, who holds it, its fingerprint and rotation period." },
    { name: "asOf", type: "string", description: "Today, as an ISO date." },
    { name: "onRotate", type: "(key) => string | Promise<string>", description: "Make a new version and return its fingerprint. Leave out to hide the button." },
    { name: "onSuspend", type: "(key, suspended) => void | Promise<void>", description: "Cut or restore access. Leave out to hide the control." },
    { name: "status", type: '"ready" | "loading"', default: '"ready"', description: "Skeleton while keys are fetched." },
    { name: "variant", type: '"list" | "cards" | "compact"', default: '"list"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<KeyCustodyTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Say who can use each key, the vendor included.", "Name what stops working before access is cut."],
    avoid: ["Showing key material. Only ever pass the fingerprint.", "Deleting keys here. Cutting access can be undone; deleting can't."],
    accessibility: ["Buttons are named with their key.", "Overdue and cut are written out, not only coloured.", "The key shapes are decoration; the text says who holds each one."],
  },
  features: [{ title: "Keys you can recognise", items: ["Teeth cut from the fingerprint", "The head shows who holds it", "Confirm in place, with the consequence"] }],
  demo: {
    steps: [
      { action: "wait", label: "Three keys, two of them yours", hold: 1300 },
      { action: "click", target: nth(".fdkc-acts button", 0), label: "Rotate one: the teeth change", hold: 2400 },
      { action: "click", target: nth(".fdkc-acts [data-quiet]", 1), label: "Cut access asks first", hold: 1900 },
      { action: "click", target: nth(".fdkc-confirm [data-danger]", 0), label: "The model weights can't be read", hold: 2000 },
      { action: "click", target: byText(".fdkc-acts button", "Restore"), label: "Restore access", hold: 1400 },
    ],
  },
});
