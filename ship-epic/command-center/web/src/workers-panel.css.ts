import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const worker = style({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  width: "100%",
  padding: "14px 0",
  textAlign: "left",
  background: "transparent",
  color: "inherit",
  border: 0,
  borderBottom: `1px solid ${vars.line}`,
  cursor: "pointer",
});
export const workerId = style({
  fontFamily: vars.mono,
  fontSize: 13,
  fontWeight: 500,
  selectors: { [`${worker}:hover &`]: { textDecoration: "underline" } },
});
export const doing = style({ fontSize: 13.5, color: vars.soft });
export const nobody = style({ paddingTop: 14 });
