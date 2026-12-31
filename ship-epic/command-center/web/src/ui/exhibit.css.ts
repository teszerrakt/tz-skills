import { style } from "@vanilla-extract/css";
import { STACKED } from "../breakpoint";
import { TILE } from "../shape";
import { vars } from "../theme.css";
import { flush } from "./looks.css";

/** White paper: an edge of its own on a sheet, or the end of the tile it lies in */
export const paper = style({
  position: "relative",
  display: "block",
  overflow: "hidden",
  background: vars.paper,
  borderRadius: TILE,
  boxShadow: `0 0 0 1px ${vars.edge}`,
  "::after": {
    content: "",
    position: "absolute",
    inset: 0,
    background: vars.veil,
    pointerEvents: "none",
  },
  selectors: {
    /** Drawn as one layer first, or the tile's corner lets the white under a dark mock through */
    [`${flush} > &`]: { flex: 1, borderRadius: 0, boxShadow: "none", willChange: "transform" },
  },
});
export const picture = style({
  display: "block",
  width: "100%",
  height: "auto",
  maxHeight: 460,
  objectFit: "contain",
  /** Shorter in a short window, so the answers stay on the first screen */
  selectors: { [`${flush} &`]: { maxHeight: "clamp(200px, 100vh - 630px, 420px)" } },
  "@media": { [STACKED]: { selectors: { [`${flush} &`]: { maxHeight: 160 } } } },
});
/** A mock's frame, as tall as what it holds */
export const mock = style({ display: "block", width: "100%", border: 0, background: vars.paper });

const sheet = style({
  margin: 0,
  background: vars.well,
  borderRadius: TILE,
  selectors: { [`${flush} > &`]: { flex: 1, background: vars.panel, borderRadius: 0 } },
});
export const quote = style([
  sheet,
  {
    padding: "18px 20px",
    fontSize: 20,
    lineHeight: 1.35,
    fontWeight: 500,
    letterSpacing: "-.014em",
    textWrap: "pretty",
    color: vars.ink,
    selectors: {
      [`${flush} > &`]: {
        padding: "4px 16px 20px",
        fontSize: 23,
        lineHeight: 1.28,
        textWrap: "balance",
        background: "transparent",
        /** Beside a taller picture its words stand in the middle of the room */
        alignContent: "center",
      },
    },
    "@media": { [STACKED]: { selectors: { [`${flush} > &`]: { fontSize: 17 } } } },
  },
]);
export const block = style([
  sheet,
  {
    padding: "14px 16px",
    overflowX: "auto",
    overflowWrap: "normal",
    color: vars.soft,
    font: `12.5px/1.6 ${vars.mono}`,
    letterSpacing: 0,
  },
]);
export const added = style({ color: vars.ok });
export const removed = style({ color: vars.bad });
export const scroll = style([
  sheet,
  { padding: "4px 16px", overflowX: "auto", overflowWrap: "normal" },
]);
export const table = style({ width: "100%", borderCollapse: "collapse", fontSize: 14 });
export const cell = style({
  padding: "9px 16px 9px 0",
  borderTop: `1px solid ${vars.line}`,
  textAlign: "left",
  verticalAlign: "top",
});
export const head = style([
  cell,
  { borderTop: 0, fontSize: 13, fontWeight: 600, letterSpacing: 0, color: vars.dim },
]);
