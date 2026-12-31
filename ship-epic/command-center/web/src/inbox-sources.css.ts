import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const grid = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  gap: 14,
});
export const source = style({
  display: "flex",
  flexDirection: "column",
  gap: 6,
  minWidth: 0,
  margin: 0,
  fontSize: 13,
});
export const wide = style({ gridColumn: "1 / -1" });
export const note = style({ color: vars.dim });
