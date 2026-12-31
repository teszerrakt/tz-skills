import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const boxes = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 210px), 1fr))",
  gap: 12,
});
export const box = style({
  display: "flex",
  flexDirection: "column",
  gap: 10,
  minWidth: 0,
  padding: 12,
  background: vars.raised,
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
});
export const picked = style({ borderColor: vars.ink });
/** Takes the spare height, so the buttons under it line up */
export const boxText = style({ flex: 1, fontSize: 13, color: vars.soft });
export const choose = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 });

export const optionNumber = style({
  padding: "0 6px",
  fontFamily: vars.mono,
  fontSize: 11,
  color: vars.dim,
  border: `1px solid ${vars.line}`,
  borderRadius: 4,
});
export const optionDetail = style({ fontSize: 13, color: vars.soft });
