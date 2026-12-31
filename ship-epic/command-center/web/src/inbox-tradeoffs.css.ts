import { style } from "@vanilla-extract/css";
import { FORCED, FORCED_EDGE } from "./breakpoint";
import { TILE } from "./shape";
import { vars } from "./theme.css";

/** Where the columns no longer fit, each row becomes a tile with its column names beside the values */
const TIGHT = "(max-width: 620px)";
const SIDE = 16;

export const frame = style({ containerType: "inline-size" });
export const table = style({
  position: "relative",
  width: "100%",
  borderCollapse: "separate",
  borderSpacing: 0,
  overflow: "clip",
  borderRadius: TILE,
  boxShadow: `inset 0 0 0 1px ${vars.line}`,
  "@container": { [TIGHT]: { display: "block", overflow: "visible", boxShadow: "none" } },
  "@media": { [FORCED]: { border: FORCED_EDGE } },
});
export const head = style({ "@container": { [TIGHT]: { display: "none" } } });
export const body = style({
  "@container": { [TIGHT]: { display: "flex", flexDirection: "column", gap: 10 } },
});
export const row = style({
  "@container": {
    [TIGHT]: {
      display: "flex",
      flexDirection: "column",
      gap: 4,
      padding: "14px 0 12px",
      background: vars.well,
      borderRadius: TILE,
      boxShadow: `inset 0 0 0 1px ${vars.edge}`,
    },
  },
});
/** Warm ground under what the asker would pick */
export const advised = style({
  background: vars.youGround,
  "@container": { [TIGHT]: { background: vars.youGround } },
});
const cell = style({
  padding: "12px 20px 12px 0",
  textAlign: "left",
  verticalAlign: "middle",
  fontSize: 14.5,
  lineHeight: 1.4,
  color: vars.soft,
  selectors: {
    "&:first-child": { paddingLeft: SIDE },
    "&:last-child": { paddingRight: 12 },
    [`${row}:not(:first-child, ${advised}, ${advised} + *) > &`]: {
      boxShadow: `inset 0 1px 0 ${vars.line}`,
    },
  },
  "@container": {
    [TIGHT]: { selectors: { "&&&": { padding: `0 ${SIDE}px`, boxShadow: "none" } } },
  },
});
export const headCell = style([
  cell,
  {
    paddingTop: 9,
    paddingBottom: 9,
    fontSize: 13,
    fontWeight: 600,
    letterSpacing: 0,
    color: vars.dim,
    background: vars.well,
    boxShadow: `inset 0 -1px 0 ${vars.line}`,
  },
]);
export const name = style([
  cell,
  {
    fontSize: 15.5,
    fontWeight: 700,
    letterSpacing: "-.01em",
    color: vars.ink,
    "@container": { [TIGHT]: { fontSize: 17 } },
  },
]);
export const value = style([
  cell,
  {
    "@container": {
      [TIGHT]: {
        selectors: { "&::before": { content: "attr(data-column) ': '", color: vars.dim } },
      },
    },
  },
]);
/** The option's letter beside its name */
export const named = style({ display: "flex", alignItems: "center", gap: 12 });
/** Such as "2 hours", which reads as one word */
export const brief = style({ whiteSpace: "nowrap" });
export const says = cell;
export const pick = style([
  cell,
  {
    textAlign: "right",
    "@container": {
      [TIGHT]: { display: "grid", selectors: { "&&&": { padding: "10px 12px 0" } } },
    },
  },
]);
