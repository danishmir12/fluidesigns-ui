/**
 * Documented copy of the Fluidesigns foundation tokens.
 * Values mirror the @theme block in src/app/globals.css; update both together.
 */
export const COLOR_GROUPS = [
  {
    name: "Ink & text",
    description: "Text and icon colours, from primary content to disabled.",
    colors: [
      { name: "ink", value: "#111318", usage: "Primary text, primary buttons" },
      { name: "ink-2", value: "#2a2d35", usage: "Headings on tinted surfaces" },
      { name: "muted", value: "#5b606b", usage: "Secondary text, descriptions" },
      { name: "subtle", value: "#8a8f99", usage: "Placeholder, metadata" },
      { name: "faint", value: "#b4b7be", usage: "Disabled text, empty values" },
    ],
  },
  {
    name: "Surfaces & lines",
    description: "Warm neutrals keep large areas calm without feeling clinical.",
    colors: [
      { name: "surface", value: "#ffffff", usage: "Cards, tables, modals" },
      { name: "canvas", value: "#f7f7f5", usage: "App background, table header" },
      { name: "surface-2", value: "#f2f2ef", usage: "Hover, selected nav" },
      { name: "surface-3", value: "#eaeae6", usage: "Pressed, skeletons" },
      { name: "line", value: "#e5e5e1", usage: "Default borders and dividers" },
      { name: "line-strong", value: "#d3d3ce", usage: "Input borders on hover" },
    ],
  },
  {
    name: "Accent",
    description: "One accent, used sparingly: focus, selection, links and informational states.",
    colors: [
      { name: "accent", value: "#2a4bd7", usage: "Focus rings, checkboxes, links" },
      { name: "accent-hover", value: "#2340bb", usage: "Accent hover" },
      { name: "accent-soft", value: "#eef1fd", usage: "Selected rows, info backgrounds" },
      { name: "accent-line", value: "#c9d2f6", usage: "Accent borders" },
    ],
  },
  {
    name: "Status",
    description: "Each status has a strong tone for text and icons and a soft tone for backgrounds.",
    colors: [
      { name: "success", value: "#157f3d", usage: "Success text and icons" },
      { name: "success-soft", value: "#e9f5ed", usage: "Success backgrounds" },
      { name: "warning", value: "#a65a06", usage: "Warning text and icons" },
      { name: "warning-soft", value: "#fcf3e6", usage: "Warning backgrounds" },
      { name: "danger", value: "#c4302b", usage: "Destructive actions, errors" },
      { name: "danger-soft", value: "#fcecea", usage: "Error backgrounds" },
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
  { name: "xs", value: "0 1px 2px rgb(17 19 24 / 0.05)", usage: "Buttons, inputs" },
  { name: "sm", value: "0 1px 2px rgb(17 19 24 / 0.06), 0 1px 3px rgb(17 19 24 / 0.06)", usage: "Cards at rest" },
  { name: "md", value: "0 2px 4px rgb(17 19 24 / 0.04), 0 6px 16px rgb(17 19 24 / 0.08)", usage: "Popovers, dropdowns" },
  { name: "lg", value: "0 4px 8px rgb(17 19 24 / 0.04), 0 16px 40px rgb(17 19 24 / 0.12)", usage: "Modals, drawers" },
  { name: "overlay", value: "0 0 0 1px rgb(17 19 24 / 0.06), 0 24px 64px rgb(17 19 24 / 0.18)", usage: "Command palettes" },
];
