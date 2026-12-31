import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const happened = style({ paddingBottom: 10 });
export const event = style({
  display: "flex",
  gap: 16,
  padding: "12px 0",
  borderTop: `1px solid ${vars.line}`,
});
export const eventTime = style({
  flex: "none",
  width: 48,
  paddingTop: 2,
  fontFamily: vars.mono,
  fontSize: 12,
});
export const eventIcon = style({ display: "flex", paddingTop: 2 });
export const eventText = style({ display: "block", fontWeight: 500 });
export const eventDetail = style({ fontSize: 13, color: vars.dim });
