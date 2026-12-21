/**
 * Documented copy of the Fluidesigns foundation tokens.
 * Values mirror the @theme block in src/app/globals.css; update both together.
 */
export const COLOR_GROUPS = [
  {
    name: "Ink & text",
    description: "Text and icon colours on the dark canvas, from primary content to disabled. Each carries a little blue.",
    colors: [
      { name: "ink", value: "#eef0ff", usage: "Primary text" },
      { name: "ink-2", value: "#cdd2f0", usage: "Secondary headings, labels" },
      { name: "muted", value: "#9aa1c9", usage: "Descriptions, inactive nav" },
      { name: "subtle", value: "#6f769f", usage: "Placeholder, metadata" },
      { name: "faint", value: "#4b5178", usage: "Disabled text, planned items" },
    ],
  },
  {
    name: "Surfaces & lines",
    description: "Midnight-indigo surfaces instead of neutral greys; each step is a little lighter and bluer.",
    colors: [
      { name: "canvas", value: "#0a0c17", usage: "App background" },
      { name: "surface", value: "#10132a", usage: "Cards, panels, inputs" },
      { name: "surface-2", value: "#161a35", usage: "Hover" },
      { name: "surface-3", value: "#1e2344", usage: "Selected nav, pressed" },
      { name: "line", value: "#20264a", usage: "Default borders and dividers" },
      { name: "line-strong", value: "#30375f", usage: "Hover borders, input borders" },
    ],
  },
  {
    name: "Accent",
    description: "One periwinkle accent, used sparingly: primary actions, focus, selection and links.",
    colors: [
      { name: "accent", value: "#8b9dff", usage: "Primary buttons, focus rings, links" },
      { name: "accent-hover", value: "#a5b3ff", usage: "Accent hover" },
      { name: "accent-soft", value: "#1a2152", usage: "Selected backgrounds" },
      { name: "accent-line", value: "#34418f", usage: "Accent borders" },
      { name: "on-accent", value: "#0a0c17", usage: "Text on accent fills" },
    ],
  },
  {
    name: "Status",
    description: "Each status has a bright tone for text and icons and a deep tone for backgrounds.",
    colors: [
      { name: "success", value: "#4fd39a", usage: "Success text and icons" },
      { name: "success-soft", value: "#0f2b22", usage: "Success backgrounds" },
      { name: "warning", value: "#f2b45a", usage: "Warning text and icons" },
      { name: "warning-soft", value: "#2e2214", usage: "Warning backgrounds" },
      { name: "danger", value: "#ff7a7a", usage: "Destructive actions, errors" },
      { name: "danger-soft", value: "#331820", usage: "Error backgrounds" },
    ],
  },
];

export const TYPE_SCALE = [
  { name: "Display", size: 28, line: 34, weight: 600, tracking: "-0.02em", usage: "Page titles" },
  { name: "Title", size: 20, line: 28, weight: 600, tracking: "-0.015em", usage: "Section titles" },
  { name: "Heading", size: 16, line: 22, weight: 600, tracking: "-0.011em", usage: "Modal and card titles" },
  { name: "Body", size: 14, line: 22, weight: 400, tracking: "0", usage: "Long-form text" },
  { name: "UI", size: 13, line: 20, weight: 400, tracking: "0", usage: "Controls, tables, menus" },
  { name: "Small", size: 12, line: 18, weight: 400, tracking: "0", usage: "Hints, metadata" },
  { name: "Overline", size: 11, line: 16, weight: 600, tracking: "0.06em", usage: "Group labels (uppercase)" },
];

export const SPACING = [2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64];

export const RADII = [
  { name: "xs", value: 3, usage: "Tags, kbd" },
  { name: "sm", value: 4, usage: "Checkboxes, small chips" },
  { name: "md", value: 6, usage: "Buttons, inputs, menus items" },
  { name: "lg", value: 8, usage: "Tables, menus, popovers" },
  { name: "xl", value: 12, usage: "Cards, modals" },
  { name: "full", value: 999, usage: "Badges, avatars, switches" },
];

export const SHADOWS = [
  { name: "xs", value: "0 1px 2px rgb(3 4 12 / 0.4)", usage: "Buttons, inputs" },
  { name: "sm", value: "0 1px 2px rgb(3 4 12 / 0.4), 0 2px 6px rgb(3 4 12 / 0.3)", usage: "Cards at rest" },
  { name: "md", value: "0 2px 4px rgb(3 4 12 / 0.35), 0 8px 24px rgb(3 4 12 / 0.45)", usage: "Popovers, dropdowns" },
  { name: "lg", value: "0 4px 8px rgb(3 4 12 / 0.35), 0 20px 48px rgb(3 4 12 / 0.55)", usage: "Modals, drawers" },
  { name: "overlay", value: "0 0 0 1px rgb(139 157 255 / 0.08), 0 24px 80px rgb(3 4 12 / 0.7)", usage: "Command palette" },
];
