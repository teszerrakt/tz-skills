import { style } from "@vanilla-extract/css";

const SIDE = 16;

export const sources = style({ display: "flex", flexDirection: "column", gap: 10 });
export const grid = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 280px), 1fr))",
  gap: 12,
});
export const sourceHead = style({
  display: "flex",
  alignItems: "baseline",
  justifyContent: "space-between",
  gap: 12,
  padding: `11px ${SIDE}px 10px`,
  fontSize: 14.5,
  overflowWrap: "anywhere",
});
export const sourceNote = style({ margin: "-8px 0 0", padding: `0 ${SIDE}px 10px` });
export const wide = style({ gridColumn: "1 / -1" });
