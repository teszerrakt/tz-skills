import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { PAD, PAD_STACKED, TILE } from "./shape";
import { vars } from "./theme.css";
import { press } from "./ui/controls.css";
import { rows } from "./ui/looks.css";

/** Who asks, right over what it asks */
export const asked = style({ display: "flex", flexDirection: "column", gap: 10 });
export const question = style({
  margin: 0,
  fontSize: 35,
  lineHeight: 1.1,
  fontWeight: 700,
  letterSpacing: "-.027em",
  textWrap: "balance",
  /** It takes focus so that a screen reader starts here. Nothing in it can be pressed */
  outline: "none",
  "@media": { [STACKED]: { fontSize: 28, lineHeight: 1.12 } },
});
export const why = style({
  marginTop: 8,
  maxWidth: "76ch",
  fontSize: 16.5,
  color: vars.soft,
  textWrap: "pretty",
});
export const claim = style({
  margin: 0,
  fontSize: 21,
  lineHeight: 1.26,
  fontWeight: 700,
  letterSpacing: "-.016em",
  textWrap: "pretty",
});
export const anchor = style({ marginTop: 8, overflowWrap: "anywhere" });
export const example = style({
  margin: 0,
  padding: "14px 16px",
  overflowX: "auto",
  whiteSpace: "pre-wrap",
  background: vars.well,
  color: vars.soft,
  borderRadius: TILE,
  font: `12.5px/1.6 ${vars.mono}`,
  letterSpacing: 0,
});
/** A note and the two ways to rule */
export const ruling = style({ display: "flex", flexDirection: "column", gap: 8 });
export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 8,
  "@media": { [STACKED]: { display: "grid", gridTemplateColumns: "1fr 1fr" } },
});
/** What to pick and why, right over what to pick from */
export const answers = style({ display: "flex", flexDirection: "column", gap: 12 });
export const recommendation = style({
  display: "grid",
  gridTemplateColumns: "auto minmax(0, 1fr)",
  gap: 8,
  fontSize: 16,
  color: vars.soft,
});
export const spark = style({ display: "flex", paddingTop: 2, color: vars.youMark });

/** A question that waits its turn: one line to read, and a click to open it */
export const closed = style([
  rows,
  press,
  {
    display: "flex",
    alignItems: "center",
    gap: 16,
    width: "100%",
    padding: `14px 20px 14px ${PAD}px`,
    textAlign: "left",
    color: "inherit",
    border: 0,
    cursor: "pointer",
    selectors: {
      "&:hover": { background: vars.well },
      "&:active:not([data-disabled])": { scale: "0.99" },
    },
    "@media": { [STACKED]: { padding: `14px 12px 14px ${PAD_STACKED}px` } },
  },
]);
export const closedText = style({
  display: "flex",
  flexDirection: "column",
  gap: 3,
  flex: 1,
  minWidth: 0,
});
export const closedQuestion = style({
  fontSize: 16.5,
  lineHeight: 1.35,
  fontWeight: 600,
  letterSpacing: "-.01em",
  textWrap: "pretty",
});
export const closedMark = style({ color: vars.dim });
