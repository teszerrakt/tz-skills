import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const judge = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "6px 10px",
  padding: "4px 0 6px",
});
export const judgeName = style({ fontWeight: 600 });
export const verdict = style({ font: `12px/1.4 ${vars.mono}`, color: vars.dim });
export const finding = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: 12,
  padding: "10px 0",
  borderTop: `1px solid ${vars.line}`,
});
export const findingId = style({
  flex: "none",
  width: 34,
  fontFamily: vars.mono,
  fontSize: 12,
  color: vars.dim,
});
export const findingText = style({ flex: 1, minWidth: 180 });
export const findingAbout = style({ overflowWrap: "anywhere" });

const severityBase = style({
  flex: "none",
  width: 56,
  fontFamily: vars.mono,
  fontSize: 11,
  color: vars.dim,
});
export const severity = styleVariants({
  blocker: [severityBase, { color: vars.bad }],
  major: [severityBase, { color: vars.you }],
  minor: [severityBase],
  note: [severityBase],
});
