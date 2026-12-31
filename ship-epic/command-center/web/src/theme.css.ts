import { createGlobalTheme } from "@vanilla-extract/css";

/** The page is dark only. Each tone has a colour to write in and a ground to write on */
export const vars = createGlobalTheme(":root", {
  bg: "#000000",
  panel: "#0a0a0a",
  raised: "#111111",
  hover: "#1a1a1a",
  line: "#2a2a2a",
  ink: "#ededed",
  soft: "#a1a1a1",
  dim: "#8f8f8f",
  onInk: "#0a0a0a",
  you: "#f5a623",
  youGround: "#2b1d06",
  bad: "#ff6166",
  badGround: "#2d1012",
  ok: "#45d483",
  okGround: "#0b2616",
  run: "#52a8ff",
  runGround: "#0a1f38",
  sweep: "rgba(255, 255, 255, 0.6)",
  /** The ground of a picture or a mock, which are drawn for a white page */
  paper: "#ffffff",
  shadow: "rgba(0, 0, 0, 0.6)",
  sans: '"Geist", "Segoe UI", system-ui, sans-serif',
  mono: '"Geist Mono", Consolas, ui-monospace, monospace',
});

/** A mock is a document of its own, which can't read the page's CSS variables either */
export const mockColours = {
  ink: "#1c1917",
  muted: "#78716c",
  head: "#44403c",
  onDark: "#ffffff",
  line: "#e7e5e4",
  edge: "#d6d3d1",
  box: "#a8a29e",
  on: "#1d4ed8",
  onGround: "#e8eefc",
};

/** The window icon is an SVG in a data URL, which can't read the page's CSS variables */
export const faviconColours = {
  ground: "#0a0a0a",
  sail: "#ededed",
  jib: "#52a8ff",
  dot: "#f5a623",
  dotEdge: "#000",
};
