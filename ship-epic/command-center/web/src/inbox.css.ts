import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const question = style({
  fontSize: 20,
  lineHeight: 1.35,
  fontWeight: 600,
  letterSpacing: "-.02em",
});
export const claim = style([question, { fontSize: 17 }]);
/** The card a toast or a link pointed at */
export const pointedAt = style({ borderColor: vars.ink });
export const example = style({
  margin: 0,
  padding: "10px 12px",
  overflowX: "auto",
  whiteSpace: "pre-wrap",
  background: vars.bg,
  color: vars.soft,
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  font: `12.5px/1.55 ${vars.mono}`,
});
export const because = style({ fontSize: 13, color: vars.dim });
export const actions = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 });
export const spaced = style({ paddingTop: 12 });
