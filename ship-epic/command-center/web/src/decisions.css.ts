import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const decision = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  gap: 16,
});
export const decisionText = style({ flex: 1, minWidth: 260 });
export const about = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "4px 10px",
  marginBottom: 4,
  font: `12px/1.5 ${vars.mono}`,
  color: vars.dim,
});
export const choice = style({ fontSize: 16, fontWeight: 600, letterSpacing: "-.01em" });
export const changed = style({ maxWidth: "78ch", fontSize: 12.5, color: vars.dim });
export const note = style({ maxWidth: "78ch", fontSize: 13, color: vars.dim });
export const spaced = style({ paddingTop: 12 });

export const form = style({
  display: "flex",
  flexDirection: "column",
  gap: 12,
  paddingTop: 14,
  borderTop: `1px solid ${vars.line}`,
});
export const current = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
  minHeight: 46,
  padding: "8px 14px",
  color: vars.dim,
  border: `1px dashed ${vars.line}`,
  borderRadius: 6,
});
export const happens = style({
  padding: "12px 14px",
  background: vars.bg,
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
});
export const actions = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 });
