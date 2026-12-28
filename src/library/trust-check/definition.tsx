"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { attestationFor, CHANGED_BUILD, LAYERS, NOW } from "@/lib/deployment-samples";
import { TRUST_CHECK_BASE_TOKENS, TRUST_CHECK_SIZES, TRUST_CHECK_VARIANTS, TrustCheck, trustCheckTokensToStyle, resolveTrustCheckTokens } from "./trust-check";
import type { Attestation, EncryptionLayer, TrustCheckStatus, TrustCheckVariant } from "./types";

const SURFACES = ["#f5f7fd", "#f6f8f7", "#faf7f2"];
const BORDERS = ["#e2e6f3", "#dfe8e4", "#ebe5da"];

const reportFor = (status: string): Attestation =>
  status === "mismatch" ? CHANGED_BUILD : attestationFor("ward-notes", status === "expired" ? "2026-12-22T11:05:00Z" : undefined);
const layersIn = (status: string): EncryptionLayer[] =>
  status === "exposed" ? LAYERS.map((l) => (l.id === "memory" ? { ...l, on: false, method: "None", keyHolder: "Nobody", note: "Confidential mode is off on this machine. Prompts can be read from memory." } : l)) : LAYERS;

export const trustCheckDefinition = kitDefinition({
  slug: "trust-check",
  name: "Trust check",
  description:
    "Proof that the machine runs the build you approved, and that data is encrypted on disk, on the network and in memory. Each build is drawn as a pattern, so a changed one looks wrong before you read a single character.",
  file: "trust-check",
  component: "TrustCheck",
  selector: ".fdtc",
  resolve: resolveTrustCheckTokens,
  toStyle: trustCheckTokensToStyle,
  baseTokens: TRUST_CHECK_BASE_TOKENS,
  sizes: TRUST_CHECK_SIZES,
  variants: TRUST_CHECK_VARIANTS,
  defaultVariant: "card",
  readyLabel: "Verified",
  states: [
    { value: "mismatch", label: "Build changed", description: "The machine runs something else" },
    { value: "expired", label: "Check ran out", description: "The last proof is too old" },
    { value: "exposed", label: "Memory not encrypted", description: "One layer is off" },
    { value: "checking", label: "Checking", description: "Waiting for the machine" },
    { value: "loading", label: "Loading", description: "Skeleton while the report is fetched" },
  ],
  stateToProp: (s) => (s === "loading" || s === "checking" ? s : "ready"),
  options: { showCheck: true },
  contentControls: [
    { type: "toggle", key: "showCheck", label: "Check again button" },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "printSize", label: "Pattern size", min: 60, max: 150, unit: "px", when: (c) => c.variant !== "rows" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Pattern", swatches: ["#3450d8", "#0f766e", "#6d4bb0", "#161d38"] },
        { type: "color", key: "okColor", label: "Verified", swatches: ["#1b8a5a", "#0f766e", "#3450d8"] },
        { type: "color", key: "alertColor", label: "Alert", swatches: ["#c4343c", "#be185d", "#9a3412"] },
        { type: "color", key: "background", label: "Background", swatches: SWATCH.background },
        { type: "color", key: "surface", label: "Hover and quiet areas", swatches: SURFACES },
        { type: "color", key: "borderColor", label: "Border", swatches: BORDERS },
        { type: "color", key: "textColor", label: "Text", swatches: SWATCH.text },
        { type: "color", key: "mutedColor", label: "Muted text", swatches: SWATCH.muted },
      ],
    },
  ],
  Preview: ({ config: c, tokens, status, info }) => (
    <>
      <div style={{ maxWidth: c.variant === "rows" ? 520 : 370, minHeight: c.variant === "badge" ? 470 : undefined }}>
        <TrustCheck
          key={status}
          attestation={reportFor(status)}
          layers={layersIn(status)}
          now={NOW}
          onCheck={
            c.showCheck
              ? async () => {
                  await new Promise((r) => setTimeout(r, 1200));
                  return { ...reportFor(status), checkedAt: NOW };
                }
              : undefined
          }
          variant={c.variant as TrustCheckVariant}
          size={c.size}
          status={(status === "loading" || status === "checking" ? status : "ready") as TrustCheckStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Press the round arrow to run the check again. Open a layer to see the method and who holds the key. Pick the state “Build changed” to see a mismatch.</p>)}
    </>
  ),
  usage: (c, _tok, status) => ({
    types: ["Attestation", "EncryptionLayer"],
    data: `const attestation: Attestation = ${ts(reportFor(status))};\n\nconst layers: EncryptionLayer[] = ${ts(layersIn(status))};`,
    props: {
      attestation: raw("attestation"),
      layers: raw("layers"),
      now: NOW,
      onCheck: c.showCheck ? raw(`async () => ({ ...attestation, checkedAt: new Date().toISOString() })`) : undefined,
    },
  }),
  reactNote: "Client component. It compares two strings; verifying the signature on the report is your server's job.",
  props: [
    { name: "attestation", type: 'Attestation', description: "The approved build, the running build, when it was checked and what signed it." },
    { name: "layers", type: 'EncryptionLayer[]', description: "Where data is encrypted, how, and who holds the key." },
    { name: "now", type: 'string', description: "The current time as an ISO string, for the age of the check." },
    { name: "onCheck", type: '() => Promise<Attestation>', description: "Runs a new check. Shows the Check again button." },
    { name: "variant", type: '"card" | "rows" | "badge"', default: '"card"', description: "With the patterns, a plain list, or a pill that opens." },
    { name: "status", type: '"ready" | "checking" | "loading"', default: '"ready"', description: "Checking keeps the last report on screen." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<TrustCheckTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Verify the signed report on your server, then pass the result here.", "Say who holds each key. It is the first thing a security lead asks.", "Show the check next to the model it covers."],
    avoid: ["Green for a check that has run out.", "Calling a build verified because the machine is reachable."],
    accessibility: ["Match or mismatch is written as a sentence and announced.", "The two short hashes are written under the patterns.", "Layers are buttons that report whether they are open."],
  },
  features: [{ title: "Proof, not a promise", items: ["Approved and running build side by side", "A changed build turns red and draws a new pattern", "Encryption by place, with the key holder"] }],
  demo: {
    steps: [
      { action: "wait", label: "Both patterns match", hold: 1300 },
      { action: "click", target: nth(".fdtc-check", 0), label: "Ask the machine again", hold: 2200 },
      { action: "click", target: byText(".fdtc-layers button", "In memory"), label: "How memory is encrypted", hold: 1700 },
      { action: "config", patch: { state: "mismatch" }, label: "A changed build stands out", hold: 2000 },
    ],
  },
});
