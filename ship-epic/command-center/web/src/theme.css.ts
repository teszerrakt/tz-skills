import { createGlobalTheme } from "@vanilla-extract/css";

/** The browser picks one by the root's color-scheme */
function pair(light: string, dark: string): string {
  return `light-dark(${light}, ${dark})`;
}

const HAIR = "rgba(12, 44, 48, 0.09)";
const DARK_RIM = "rgba(255, 255, 255, 0.2)";

/**
 * Each tone has a colour to write in, a stronger one to draw marks in, and a ground to write on.
 * Written tones keep 4.5:1 on every surface, marks keep 3:1.
 */
export const vars = createGlobalTheme(":root", {
  /** The page, then what lies on it, then what lies on that */
  bg: pair("#dfe7e7", "#111112"),
  panel: pair("#ffffff", "#1e1e1f"),
  well: pair("#f0f5f5", "#282829"),
  raised: pair("#ffffff", "#383839"),
  hover: pair("#e6eeee", "#313132"),
  fill: pair("#cfdada", "#3b3b3c"),
  line: pair("#dce5e5", "#373738"),
  /** A shadow hardly shows in the dark, so there a menu is lighter than the sheet under it */
  menu: pair("#ffffff", "#2e2e2f"),
  menuPick: pair("#f0f5f5", "#3c3c3d"),
  /** Under the picked tab of a phone's floating bar */
  tabPick: pair("#e1eaea", "#454546"),
  menuEdge: pair(HAIR, DARK_RIM),
  /** What is not reached yet on a ring or a bar */
  track: pair("#738587", "#6b6b6c"),

  /** The hairline that ends a surface, the firmer one of a control, and two shadows */
  edge: pair(HAIR, "rgba(255, 255, 255, 0.08)"),
  rim: pair("rgba(12, 44, 48, 0.22)", DARK_RIM),
  near: pair(HAIR, "rgba(0, 0, 0, 0.32)"),
  far: pair("rgba(12, 44, 48, 0.2)", "rgba(0, 0, 0, 0.55)"),

  ink: pair("#0c1b1d", "#f3f3f4"),
  soft: pair("#3a4a4c", "#c4c4c5"),
  dim: pair("#506164", "#a7a7a8"),

  you: pair("#8f4300", "#ffbe4d"),
  youMark: pair("#c86400", "#ffb224"),
  youFill: pair("#ffb224", "#ffb224"),
  youFillHover: pair("#ffa40a", "#ffc252"),
  onYou: pair("#2a1700", "#2a1700"),
  youGround: pair("#ffefd1", "#342a1a"),
  youEdge: pair("#f3d49c", "#594626"),
  bad: pair("#b3192b", "#ff9092"),
  badMark: pair("#db2c3b", "#ff6468"),
  badGround: pair("#fde4e6", "#43222a"),
  ok: pair("#0b6235", "#5cdb97"),
  okMark: pair("#138a4b", "#35c57b"),
  run: pair("#0a52b8", "#83bdff"),
  runMark: pair("#1a70df", "#4a9fff"),

  /** The ground of a picture or a mock, which are drawn for a white page */
  paper: "#ffffff",
  /** Lies over that paper, so a white page doesn't glare in a dark room */
  veil: pair("rgba(11, 18, 19, 0)", "rgba(17, 17, 18, 0.1)"),

  sans: '"Schibsted Grotesk", "Segoe UI Variable Text", "Segoe UI", -apple-system, system-ui, sans-serif',
  mono: '"Geist Mono", ui-monospace, "SF Mono", Consolas, monospace',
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
