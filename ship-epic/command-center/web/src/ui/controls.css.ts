import { style } from "@vanilla-extract/css";
import { FORCED, FORCED_EDGE, FORCED_PICK, STACKED } from "../breakpoint";
import { SETTLE, TINT } from "../motion";
import { CONTROL, TILE } from "../shape";
import { vars } from "../theme.css";

/** Gives under the finger at once, and springs back when let go */
export const press = style({
  transition: `scale ${SETTLE}, background-color ${TINT}, color ${TINT}, box-shadow ${TINT}`,
  selectors: {
    "&:active:not([data-disabled])": { scale: "0.975", transitionDuration: "70ms, 0s, 0s, 0s" },
  },
});

const button = style([
  press,
  {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    minHeight: 40,
    padding: "0 18px",
    border: 0,
    borderRadius: CONTROL,
    background: "transparent",
    color: vars.ink,
    fontSize: 15,
    fontWeight: 600,
    whiteSpace: "nowrap",
    cursor: "pointer",
    selectors: { "&[data-disabled]": { cursor: "default" } },
    "@media": { [STACKED]: { minHeight: 48 }, [FORCED]: { border: FORCED_EDGE } },
  },
]);
const OFF = { background: vars.fill, color: vars.dim, boxShadow: "none" };
export const btn = style([
  button,
  {
    background: vars.raised,
    boxShadow: `inset 0 0 0 1px ${vars.rim}, 0 1px 2px ${vars.near}`,
    selectors: { "&:hover": { background: vars.hover }, "&[data-disabled]": OFF },
  },
]);
/** The user's next move. A view has one of these at most */
export const btnMain = style([
  button,
  {
    background: vars.youFill,
    color: vars.onYou,
    boxShadow: `0 1px 2px ${vars.near}`,
    selectors: { "&:hover": { background: vars.youFillHover }, "&[data-disabled]": OFF },
  },
]);
/** A move that waits for the user beside a louder one */
export const btnSoft = style([
  button,
  {
    background: vars.youGround,
    color: vars.you,
    selectors: { "&:hover": { background: vars.youEdge } },
  },
]);
/** Sends what the user typed */
export const btnInk = style([
  button,
  {
    background: vars.ink,
    color: vars.panel,
    selectors: { "&:hover": { background: vars.soft }, "&[data-disabled]": OFF },
  },
]);
const btnQuiet = style([
  button,
  { color: vars.soft, selectors: { "&:hover": { color: vars.ink, background: vars.hover } } },
]);
/** A quiet button inside a line of text */
export const btnInline = style([
  btnQuiet,
  {
    minHeight: 28,
    padding: "0 8px",
    borderRadius: CONTROL,
    fontSize: 13,
    color: vars.run,
    selectors: { "&:hover": { color: vars.run } },
    "@media": { [STACKED]: { minHeight: 44 }, [FORCED]: { border: 0 } },
  },
]);

export const textBox = style({
  flex: 1,
  minWidth: 0,
  minHeight: 44,
  maxHeight: 240,
  padding: "11px 16px",
  resize: "none",
  /** Grows with what is typed, where the browser can */
  fieldSizing: "content",
  background: vars.well,
  color: vars.ink,
  border: 0,
  borderRadius: CONTROL,
  boxShadow: `inset 0 0 0 1px ${vars.rim}`,
  "::placeholder": { color: vars.dim, opacity: 1 },
  "@media": {
    [STACKED]: { minHeight: 48, padding: "12px 16px" },
    [FORCED]: { border: FORCED_EDGE },
  },
});

export const options = style({ display: "flex", flexDirection: "column", gap: 8 });
export const option = style([
  press,
  {
    display: "flex",
    alignItems: "center",
    gap: 14,
    width: "100%",
    minHeight: 56,
    padding: "12px 16px",
    fontWeight: 600,
    textAlign: "left",
    background: vars.well,
    color: vars.ink,
    border: 0,
    borderRadius: TILE,
    boxShadow: `inset 0 0 0 1px ${vars.edge}`,
    cursor: "pointer",
    selectors: {
      "&:hover": { background: vars.hover },
      "&:active:not([data-disabled])": { scale: "0.99" },
      "&[data-checked]": { boxShadow: `inset 0 0 0 2px ${vars.ink}` },
    },
    "@media": {
      [FORCED]: {
        border: FORCED_EDGE,
        selectors: { "&[data-checked]": { outline: FORCED_PICK, outlineOffset: -2 } },
      },
    },
  },
]);
/** Shows that the row it stands in is one choice of several */
export const radio = style({
  flex: "none",
  width: 20,
  height: 20,
  borderRadius: 10,
  background: vars.raised,
  boxShadow: `inset 0 0 0 2px ${vars.dim}`,
  transition: `box-shadow ${TINT}`,
  selectors: { "[data-checked] > &": { boxShadow: `inset 0 0 0 6px ${vars.ink}` } },
  "@media": {
    [FORCED]: {
      border: FORCED_EDGE,
      selectors: { "[data-checked] > &": { border: "6px solid Highlight" } },
    },
  },
});
