import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const recommended = style({ borderColor: vars.ink });
export const optionNumber = style({
  padding: "0 6px",
  fontFamily: vars.mono,
  fontSize: 11,
  color: vars.dim,
  border: `1px solid ${vars.line}`,
  borderRadius: 4,
});
export const optionDetail = style({ fontSize: 13, color: vars.soft });
