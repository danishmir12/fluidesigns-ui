"use client";

import { kitDefinition, SWATCH, ts } from "@/lib/kit-definition";
import { raw } from "@/lib/codegen";
import { byText, nth } from "@/lib/demo";
import { PERMISSIONS, ROLES } from "@/lib/security-samples";
import { ROLE_MATRIX_BASE_TOKENS, ROLE_MATRIX_SIZES, ROLE_MATRIX_VARIANTS, RoleMatrix, roleMatrixTokensToStyle, resolveRoleMatrixTokens } from "./role-matrix";
import type { RoleMatrixStatus, RoleMatrixVariant } from "./types";

export const roleMatrixDefinition = kitDefinition({
  slug: "role-matrix",
  name: "Role matrix",
  description:
    "What each role may do, side by side. Click a mark to go from not allowed, to needs approval, to allowed. Changes wait in a bar that counts the people they touch and warns before sensitive data opens up.",
  file: "role-matrix",
  component: "RoleMatrix",
  selector: ".fdrm",
  resolve: resolveRoleMatrixTokens,
  toStyle: roleMatrixTokensToStyle,
  baseTokens: ROLE_MATRIX_BASE_TOKENS,
  sizes: ROLE_MATRIX_SIZES,
  variants: ROLE_MATRIX_VARIANTS,
  defaultVariant: "matrix",
  readyLabel: "Ready",
  states: [
    { value: "readonly", label: "Read only", description: "For people who may look but not edit" },
    { value: "loading", label: "Loading", description: "Skeleton while roles are fetched" },
  ],
  options: { roleId: "reviewer" },
  contentControls: [
    {
      type: "select",
      key: "roleId",
      label: "Role shown first",
      options: ROLES.map((r) => ({ label: r.name, value: r.id })),
      when: (c) => c.variant !== "matrix",
    },
  ],
  tokenControls: [
    {
      title: "Shape",
      controls: [
        { type: "slider", key: "radius", label: "Radius", min: 0, max: 26, unit: "px" },
        { type: "slider", key: "padding", label: "Padding", min: 8, max: 32, unit: "px" },
        { type: "slider", key: "rowHeight", label: "Row height", min: 34, max: 64, unit: "px" },
        { type: "slider", key: "columnWidth", label: "Column width", min: 72, max: 150, unit: "px", when: (c) => c.variant === "matrix" },
        { type: "slider", key: "fontSize", label: "Font size", min: 11, max: 16, step: 0.5, unit: "px" },
      ],
    },
    {
      title: "Colour",
      controls: [
        { type: "color", key: "accent", label: "Accent", swatches: ["#3450d8", "#1f6f5c", "#6d4bb0", "#181d2e"] },
        { type: "color", key: "askColor", label: "Needs approval", swatches: ["#96590c", "#a16207", "#7048e8"] },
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
      <div style={{ maxWidth: c.variant === "matrix" ? 720 : 520 }}>
        <RoleMatrix
          key={c.roleId}
          roles={ROLES}
          groups={PERMISSIONS}
          defaultRoleId={c.roleId}
          onSave={() => new Promise((r) => setTimeout(r, 600))}
          variant={c.variant as RoleMatrixVariant}
          size={c.size}
          status={status as RoleMatrixStatus}
          tokens={tokens}
        />
      </div>
      {info(<p>Click a mark to change it; the owner role is locked. Click a role name to follow its column. Let members read others&apos; chats to see the warning.</p>)}
    </>
  ),
  usage: (c) => ({
    types: ["MatrixGroup", "MatrixRole"],
    data: `const roles: MatrixRole[] = ${ts(ROLES)};
const groups: MatrixGroup[] = ${ts(PERMISSIONS)};`,
    props: {
      roles: raw("roles"),
      groups: raw("groups"),
      defaultRoleId: c.variant === "matrix" ? undefined : c.roleId,
      onSave: raw('async (changes) => { await fetch("/api/roles", { method: "PATCH", body: JSON.stringify(changes) }); }'),
    },
  }),
  reactNote: "Client component. Your data goes in as props; the callbacks can be async.",
  props: [
    { name: "roles", type: "MatrixRole[]", description: "Name, head count, a few faces, and whether it is locked." },
    { name: "groups", type: "MatrixGroup[]", description: "Permissions by area. Each says yes, ask or no per role; sensitive ones warn before they open up." },
    { name: "onSave", type: "(changes: RoleChange[]) => void | Promise<void>", description: "Every pending change at once. Throw to keep them pending." },
    { name: "defaultRoleId", type: "string", description: "First role in the one-role and compare layouts." },
    { name: "status", type: '"ready" | "readonly" | "loading"', default: '"ready"', description: "Read only turns the marks into plain icons." },
    { name: "variant", type: '"matrix" | "single" | "compare"', default: '"matrix"', description: "Layout." },
    { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Padding and type size." },
    { name: "tokens", type: "Partial<RoleMatrixTokens>", description: "Override any visual value." },
  ],
  guidelines: {
    use: ["Write permissions as things people do: put a model live, not deploy:write.", "Mark what opens personal data as sensitive.", "Check permissions on the server too. This only edits them."],
    avoid: ["Saving on every click. A slip would be live at once.", "More than six roles side by side. Use compare."],
    accessibility: ["Every mark is a button named with its role, permission and state.", "Row and column headers are real table headers.", "The pending bar is announced as it changes."],
  },
  features: [
    { title: "Edit without surprises", items: ["Three answers, not two: approval sits between yes and no", "Counts the people a change touches", "Compare hides everything two roles share"] },
  ],
  demo: {
    steps: [
      { action: "wait", label: "Four roles, eight permissions", hold: 1200 },
      { action: "click", target: byText(".fdrm-role", "Member"), label: "Follow one role", hold: 1100 },
      { action: "click", target: nth("button.fdrm-cell", 11), label: "Let members read others' chats", hold: 2200 },
      { action: "click", target: byText(".fdrm-bar button", "Undo"), label: "358 people is too many. Undo", hold: 1200 },
      { action: "config", patch: { variant: "compare" }, label: "Compare two roles", hold: 2000 },
    ],
  },
});
