/**
 * Documented copy of the Fluidesigns foundation tokens.
 * Values mirror the @theme block in src/app/globals.css; update both together.
 */
export const COLOR_GROUPS = [
  {
    name: "Ink & text",
    description: "Text and icon colours on the light canvas, from primary content to disabled. Each carries a little blue.",
    colors: [
      { name: "ink", value: "#12162e", usage: "Primary text" },
      { name: "ink-2", value: "#2e3557", usage: "Secondary headings, labels" },
      { name: "muted", value: "#525a80", usage: "Descriptions, inactive nav" },
      { name: "subtle", value: "#5f678d", usage: "Placeholder, metadata" },
      { name: "faint", value: "#99a1c3", usage: "Disabled text, line numbers" },
    ],
  },
  {
    name: "Surfaces & lines",
    description: "White and pale blue surfaces instead of neutral greys; each step is a little deeper and bluer.",
    colors: [
      { name: "canvas", value: "#f8f9fe", usage: "App background" },
      { name: "surface", value: "#ffffff", usage: "Cards, panels, inputs" },
      { name: "surface-2", value: "#f1f3fc", usage: "Hover" },
      { name: "surface-3", value: "#e6eafa", usage: "Selected nav, pressed" },
      { name: "line", value: "#e2e6f5", usage: "Default borders and dividers" },
      { name: "line-strong", value: "#c7cee8", usage: "Hover borders, input borders" },
    ],
  },
  {
    name: "Accent",
    description: "One cobalt accent, used sparingly: primary actions, focus, selection and links.",
    colors: [
      { name: "accent", value: "#3450d8", usage: "Primary buttons, focus rings, links" },
      { name: "accent-hover", value: "#2740bd", usage: "Accent hover" },
      { name: "accent-soft", value: "#eaeefe", usage: "Selected backgrounds" },
      { name: "accent-line", value: "#bfcaf8", usage: "Accent borders" },
      { name: "on-accent", value: "#ffffff", usage: "Text on accent fills" },
    ],
  },
  {
    name: "Status",
    description: "Each status has a deep tone for text and icons and a pale tone for backgrounds.",
    colors: [
      { name: "success", value: "#0b7a4b", usage: "Success text and icons" },
      { name: "success-soft", value: "#e3f6ec", usage: "Success backgrounds" },
      { name: "warning", value: "#93560a", usage: "Warning text and icons" },
      { name: "warning-soft", value: "#fdf1dc", usage: "Warning backgrounds" },
      { name: "danger", value: "#c5303a", usage: "Destructive actions, errors" },
      { name: "danger-soft", value: "#fdebec", usage: "Error backgrounds" },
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
  { name: "xs", value: "0 1px 2px rgb(24 32 80 / 0.05)", usage: "Buttons, inputs" },
  { name: "sm", value: "0 1px 2px rgb(24 32 80 / 0.05), 0 2px 6px rgb(24 32 80 / 0.05)", usage: "Cards at rest" },
  { name: "md", value: "0 2px 4px rgb(24 32 80 / 0.05), 0 8px 24px rgb(24 32 80 / 0.1)", usage: "Popovers, dropdowns" },
  { name: "lg", value: "0 4px 8px rgb(24 32 80 / 0.05), 0 20px 48px rgb(24 32 80 / 0.14)", usage: "Modals, drawers" },
  { name: "overlay", value: "0 0 0 1px rgb(24 32 80 / 0.04), 0 24px 80px rgb(24 32 80 / 0.22)", usage: "Command palette" },
];
