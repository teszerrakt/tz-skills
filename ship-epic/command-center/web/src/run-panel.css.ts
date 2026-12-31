import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const merged = style({ display: "flex", alignItems: "baseline", gap: 8 });
export const mergedCount = style({
  fontSize: 32,
  lineHeight: 1,
  fontWeight: 600,
  letterSpacing: "-.03em",
});
export const orchestrator = style({ display: "flex", flexDirection: "column", gap: 2 });
export const plan = style({
  display: "flex",
  alignItems: "baseline",
  gap: 10,
  fontSize: 13.5,
  color: vars.soft,
});
export const planId = style({ flex: "none", width: 66, fontFamily: vars.mono, fontSize: 12 });
export const later = style({ fontSize: 13.5, color: vars.soft });
