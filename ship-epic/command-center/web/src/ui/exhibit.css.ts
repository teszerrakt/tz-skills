import { style } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const picture = style({
  display: "block",
  maxWidth: "100%",
  borderRadius: 4,
  background: vars.paper,
});
export const quote = style({
  margin: 0,
  padding: "2px 0 2px 10px",
  borderLeft: `3px solid ${vars.line}`,
  color: vars.soft,
});
export const block = style({
  margin: 0,
  padding: "10px 12px",
  overflowX: "auto",
  background: vars.bg,
  color: vars.soft,
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  font: `12.5px/1.55 ${vars.mono}`,
});
export const added = style({ color: vars.ok });
export const removed = style({ color: vars.bad });
export const scroll = style({ overflowX: "auto" });
export const table = style({ width: "100%", borderCollapse: "collapse" });
export const cell = style({
  padding: "8px 10px",
  borderBottom: `1px solid ${vars.line}`,
  textAlign: "left",
  verticalAlign: "top",
});
export const head = style([cell, { fontSize: 12, fontWeight: 500, color: vars.dim }]);
/** A card's mock: its own document, as tall as what it holds */
export const mock = style({
  display: "block",
  width: "100%",
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  background: vars.paper,
});
