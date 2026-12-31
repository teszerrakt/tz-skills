import { globalStyle, style } from "@vanilla-extract/css";
import { FORCED, FORCED_EDGE, STACKED } from "./breakpoint";
import { CONTROL, TILE } from "./shape";
import { vars } from "./theme.css";

const INSET = TILE - CONTROL;

/** One box to write in, with the button that sends it inside */
export const typed = style({
  display: "flex",
  alignItems: "flex-end",
  gap: INSET,
  padding: INSET,
  background: vars.well,
  borderRadius: TILE,
  boxShadow: `inset 0 0 0 1px ${vars.rim}`,
  selectors: {
    "&:has(textarea:focus-visible)": { outline: `3px solid ${vars.runMark}`, outlineOffset: 0 },
  },
  "@media": { [FORCED]: { border: FORCED_EDGE } },
});
globalStyle(`${typed} > textarea`, {
  minHeight: 40,
  padding: "9px 12px",
  background: "transparent",
  boxShadow: "none",
  outline: "none",
  "@media": { [STACKED]: { minHeight: 48, padding: "12px 12px" }, [FORCED]: { border: 0 } },
});
export const pass = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px 14px",
  marginTop: -8,
});
export const passButton = style({ "@media": { [STACKED]: { flex: "1 0 100%" } } });
export const passText = style({ flex: "1 1 220px" });
