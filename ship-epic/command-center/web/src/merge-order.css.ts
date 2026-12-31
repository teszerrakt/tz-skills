import { style } from "@vanilla-extract/css";

export const line = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "flex-start",
  gap: 16,
});
export const place = style({ flex: "none", width: 24, paddingTop: 2 });
export const ticketId = style({ flex: "none", width: 66, paddingTop: 2 });
export const text = style({ flex: 1, minWidth: 220 });
export const groupName = style({ selectors: { "&:not(:first-child)": { paddingTop: 12 } } });
