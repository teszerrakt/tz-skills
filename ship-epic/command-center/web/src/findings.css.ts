import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { vars } from "./theme.css";

export const ticketName = style({
  margin: 0,
  fontSize: 23,
  lineHeight: 1.3,
  fontWeight: 700,
  letterSpacing: "-.02em",
  textWrap: "balance",
});
export const judge = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "4px 10px",
  padding: "12px 16px",
});
export const judgeName = style({ fontWeight: 600, letterSpacing: "-.01em" });
export const finding = style({
  position: "relative",
  display: "grid",
  gridTemplate: `"id severity text outcome" / 24px 70px minmax(0, 1fr) auto`,
  alignItems: "baseline",
  gap: "6px 12px",
  padding: "14px 16px",
  "::before": {
    content: "",
    position: "absolute",
    inset: "0 16px auto",
    height: 1,
    background: vars.line,
  },
  "@media": {
    [STACKED]: {
      gridTemplate: `"id severity outcome" "text text text" / auto auto minmax(0, 1fr)`,
      justifyItems: "start",
    },
  },
});
export const findingId = style({ gridArea: "id", fontSize: 13, color: vars.dim });
export const findingText = style({
  display: "flex",
  flexDirection: "column",
  gap: 4,
  gridArea: "text",
});
export const findingAbout = style({ overflowWrap: "anywhere" });
export const outcome = style({
  gridArea: "outcome",
  "@media": { [STACKED]: { justifySelf: "end", textAlign: "right" } },
});
export const severity = style({ gridArea: "severity", justifySelf: "start" });
