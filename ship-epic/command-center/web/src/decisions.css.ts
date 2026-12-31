import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { TILE } from "./shape";
import { vars } from "./theme.css";
import { arriving } from "./ui/looks.css";

export const decision = style({
  display: "flex",
  alignItems: "center",
  gap: 16,
  "@media": { [STACKED]: { alignItems: "flex-start", gap: 8 } },
});
export const decisionText = style({ flex: 1, minWidth: 0 });
export const about = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "2px 7px",
  marginBottom: 6,
  fontSize: 13,
  letterSpacing: 0,
  color: vars.dim,
});
export const asked = style({ color: vars.soft, textWrap: "pretty" });
export const choice = style({
  marginTop: 1,
  fontSize: 18,
  lineHeight: 1.35,
  fontWeight: 600,
  letterSpacing: "-.016em",
});
export const changed = style({
  marginTop: 4,
  maxWidth: "78ch",
  fontSize: 13,
  letterSpacing: 0,
  color: vars.dim,
});
export const note = style({
  marginTop: 4,
  maxWidth: "78ch",
  fontSize: 13,
  letterSpacing: 0,
  color: vars.dim,
});

export const form = style([
  arriving,
  { display: "flex", flexDirection: "column", gap: 14, marginTop: 22 },
]);
export const current = style({
  display: "flex",
  alignItems: "center",
  gap: 14,
  minHeight: 56,
  padding: "12px 16px",
  color: vars.dim,
  borderRadius: TILE,
  boxShadow: `inset 0 0 0 1px ${vars.edge}`,
});
export const happens = style({ marginTop: 6, fontSize: 14.5, color: vars.soft });
/** It takes focus when the form opens, and nothing in it can be pressed */
export const formTitle = style({ outline: "none" });
export const reason = style({ display: "flex", flexDirection: "column", gap: 8 });
export const actions = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 8,
  "@media": { [STACKED]: { display: "grid" } },
});
/** Narrow on a phone, so the answer beside it keeps its lines whole */
export const change = style({ "@media": { [STACKED]: { padding: "0 13px" } } });
