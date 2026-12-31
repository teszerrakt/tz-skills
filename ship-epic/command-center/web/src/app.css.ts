import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { vars } from "./theme.css";

export const page = style({
  display: "flex",
  flexDirection: "column",
  height: "100%",
  "@media": { [STACKED]: { display: "block", height: "auto" } },
});
export const columns = style({
  display: "grid",
  gridTemplateColumns: "340px minmax(0, 1fr) 380px",
  flex: 1,
  minHeight: 0,
  "@media": { [STACKED]: { display: "block" } },
});

const column = style({
  display: "flex",
  flexDirection: "column",
  gap: 28,
  padding: 28,
  overflow: "auto",
  "@media": {
    [STACKED]: { overflow: "visible", padding: "24px 16px", borderTop: `1px solid ${vars.line}` },
  },
});
const WIDE = "(min-width: 1181px)";
export const left = style([
  column,
  { "@media": { [WIDE]: { paddingLeft: 32, borderRight: `1px solid ${vars.line}` } } },
]);
export const middle = style([
  column,
  { gap: 20, "@media": { [WIDE]: { padding: "24px 32px 48px" } } },
]);
export const right = style([
  column,
  { gap: 0, "@media": { [WIDE]: { paddingRight: 32, borderLeft: `1px solid ${vars.line}` } } },
]);
