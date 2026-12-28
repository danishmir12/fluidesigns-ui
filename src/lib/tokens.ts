/**
 * Documented copy of the Fluidesigns foundation tokens.
 * Values mirror the @theme block in src/app/globals.css; update both together.
 */
export const COLOR_GROUPS = [
  {
    name: "Ink & text",
    description: "Text and icon colours on the light canvas, from primary content to disabled.",
    colors: [
      { name: "ink", value: "#0d0d0e", usage: "Primary text" },
      { name: "ink-2", value: "#3d3d40", usage: "Secondary headings, labels" },
      { name: "muted", value: "#66666a", usage: "Descriptions, inactive nav" },
      { name: "subtle", value: "#6f6f74", usage: "Placeholder, metadata" },
      { name: "faint", value: "#a6a6ab", usage: "Disabled text, line numbers" },
    ],
  },
  {
    name: "Surfaces & lines",
    description: "A soft grey frame, a near-white panel and white cards. Borders are hairlines.",
    colors: [
      { name: "canvas", value: "#f4f4f4", usage: "The frame around the page" },
      { name: "panel", value: "#fcfcfc", usage: "Page background" },
      { name: "surface", value: "#ffffff", usage: "Cards, panels, inputs" },
      { name: "surface-2", value: "#f5f5f5", usage: "Hover" },
      { name: "surface-3", value: "#eaeaea", usage: "Selected nav, pressed" },
      { name: "line", value: "#e9e9e9", usage: "Default borders and dividers" },
      { name: "line-strong", value: "#d6d6d6", usage: "Hover borders, input borders" },
    ],
  },
  {
    name: "Accent",
    description: "One cobalt accent, used sparingly: focus rings, links and progress. Primary buttons are ink.",
    colors: [
      { name: "accent", value: "#3450d8", usage: "Focus rings, links, progress" },
      { name: "accent-hover", value: "#2740bd", usage: "Accent hover" },
      { name: "accent-soft", value: "#eef1fd", usage: "Selected backgrounds" },
      { name: "accent-line", value: "#c9d2f7", usage: "Accent borders" },
      { name: "on-accent", value: "#ffffff", usage: "Text on accent fills" },
    ],
  },
  {
    name: "Status",
    description: "Each status has a deep tone for text and icons and a pale tone for backgrounds.",
    colors: [
      { name: "success", value: "#177245", usage: "Success text and icons" },
      { name: "success-soft", value: "#eaf5ee", usage: "Success backgrounds" },
      { name: "warning", value: "#8a5a0b", usage: "Warning text and icons" },
      { name: "warning-soft", value: "#fbf3e0", usage: "Warning backgrounds" },
      { name: "danger", value: "#c0362f", usage: "Destructive actions, errors" },
      { name: "danger-soft", value: "#fcefee", usage: "Error backgrounds" },
    ],
  },
];

export const TYPE_SCALE = [
  { name: "Display", size: 32, line: 44, weight: 600, tracking: "-0.025em", usage: "Page titles" },
  { name: "Title", size: 20, line: 24, weight: 600, tracking: "-0.02em", usage: "Section titles" },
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
  { name: "md", value: 7, usage: "Buttons, inputs, menus items" },
  { name: "lg", value: 9, usage: "Tables, menus, popovers" },
  { name: "xl", value: 14, usage: "Cards, modals" },
  { name: "2xl", value: 18, usage: "Page panel, preview stage" },
  { name: "full", value: 999, usage: "Badges, avatars, switches" },
];

export const SHADOWS = [
  { name: "xs", value: "0 1px 2px rgb(0 0 0 / 0.05)", usage: "Buttons, inputs" },
  { name: "sm", value: "0 0 0 1px rgb(0 0 0 / 0.07), 0 1px 2px rgb(0 0 0 / 0.05)", usage: "Cards at rest" },
  { name: "md", value: "0 0 0 1px rgb(0 0 0 / 0.06), 0 8px 24px rgb(0 0 0 / 0.08)", usage: "Popovers, dropdowns" },
  { name: "lg", value: "0 4px 8px rgb(0 0 0 / 0.04), 0 20px 48px rgb(0 0 0 / 0.12)", usage: "Modals, drawers" },
  { name: "overlay", value: "0 0 0 1px rgb(0 0 0 / 0.06), 0 24px 80px rgb(0 0 0 / 0.18)", usage: "Command palette" },
];
