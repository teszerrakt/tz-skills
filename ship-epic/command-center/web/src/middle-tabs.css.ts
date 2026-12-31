import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const tabRow = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 });
export const tabList = style({ display: "flex", flexWrap: "wrap", gap: 8 });
export const tabButton = style({
  display: "flex",
  alignItems: "center",
  gap: 8,
  minHeight: 40,
  padding: "0 16px",
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  background: "transparent",
  color: vars.soft,
  fontWeight: 500,
  cursor: "pointer",
  selectors: {
    "&[data-selected]": {
      borderColor: vars.ink,
      background: vars.hover,
      color: vars.ink,
      fontWeight: 600,
    },
  },
});
