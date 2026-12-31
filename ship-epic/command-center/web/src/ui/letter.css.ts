import { globalStyle, style } from "@vanilla-extract/css";
import { STACKED } from "../breakpoint";
import { CHIP } from "../shape";
import { vars } from "../theme.css";

const LETTER = 24;

const square = style({
  flex: "none",
  display: "inline-grid",
  placeItems: "center",
  width: LETTER,
  height: LETTER,
  borderRadius: CHIP,
  fontSize: 13,
  lineHeight: 1,
  fontWeight: 700,
  letterSpacing: 0,
});
export const letter = style([square, { background: vars.fill, color: vars.ink }]);
export const letterPicked = style([square, { background: vars.youFill, color: vars.onYou }]);
/** Over the option's own ground, where a tinted badge would drown */
export const advised = style({
  /** After the name's last word, until a phone gives the reason a line of its own */
  display: "inline-flex",
  gap: 6,
  marginLeft: 6,
  verticalAlign: "-2px",
  color: vars.you,
  fontSize: 13,
  lineHeight: 1.4,
  fontWeight: 600,
  letterSpacing: 0,
});
/** The spark's meaning, for a screen reader */
export const spoken = style({
  position: "absolute",
  width: 1,
  height: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
});
/** A wide window says it in a line of its own over the options */
export const reason = style({
  display: "none",
  "@media": { [STACKED]: { display: "block" } },
  /** It is written to follow "because" */
  selectors: { "&::first-letter": { textTransform: "uppercase" } },
});
globalStyle(`${advised}:has(> ${reason})`, {
  "@media": { [STACKED]: { display: "flex", marginLeft: 0, marginTop: 2 } },
});
