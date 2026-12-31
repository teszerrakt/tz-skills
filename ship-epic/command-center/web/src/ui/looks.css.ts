import { keyframes, style } from "@vanilla-extract/css";
import { FORCED, FORCED_EDGE, STACKED } from "../breakpoint";
import { SETTLE } from "../motion";
import { PAD, PAD_STACKED, SHEET, TILE } from "../shape";
import { vars } from "../theme.css";

const arrive = keyframes({ from: { opacity: 0, transform: "scale(.985)" } });
/** A sheet that has just taken its place. Its top stays put, since a link may be scrolling to it */
export const arriving = style({
  transformOrigin: "50% 0",
  animation: `${arrive} ${SETTLE} backwards`,
});

/** For paths and commands */
export const mono = style({
  fontFamily: vars.mono,
  fontSize: 12.5,
  letterSpacing: 0,
  color: vars.dim,
});
/** A ticket's or a finding's id. Digits of one width would also widen its hyphen */
export const idText = style({ fontWeight: 500, letterSpacing: 0, whiteSpace: "nowrap" });
export const whole = style({ whiteSpace: "nowrap" });
export const small = style({ fontSize: 13, lineHeight: 1.45, letterSpacing: 0, color: vars.dim });
export const codeText = style({ fontFamily: vars.mono, fontSize: "0.93em", letterSpacing: 0 });
export const iconFixed = style({ display: "block", flex: "none" });
/** One of the two stands where the other did, by what the control around them says */
export const whenIdle = style({
  selectors: { ":is([data-selected], [data-checked]) &": { display: "none" } },
});
export const whenPicked = style({
  selectors: { ":not([data-selected], [data-checked]) > &": { display: "none" } },
});
export const summary = style({ color: vars.soft });
export const inkText = style({ color: vars.ink });
export const grow = style({ flex: 1 });
export const heading = style({
  margin: 0,
  fontSize: 28,
  lineHeight: 1.14,
  fontWeight: 700,
  letterSpacing: "-.022em",
  textWrap: "balance",
  "@media": { [STACKED]: { fontSize: 25 } },
});
/** The small heading over a group */
export const label = style({
  margin: 0,
  fontSize: 15,
  lineHeight: 1.4,
  fontWeight: 700,
  letterSpacing: "-.008em",
  color: vars.ink,
});
/** The heading of one part of a tab, on the ground between two sheets */
export const section = style({
  padding: `4px ${PAD}px 0`,
  selectors: { "&:not(:first-child)": { paddingTop: 24 } },
  "@media": { [STACKED]: { padding: `4px ${PAD_STACKED}px 0` } },
});
export const sectionTitle = style({
  margin: 0,
  fontSize: 21,
  lineHeight: 1.3,
  fontWeight: 700,
  letterSpacing: "-.018em",
});
export const sectionCount = style({ color: vars.dim, fontWeight: 500 });
export const stack = style({ display: "flex", flexDirection: "column", gap: 10 });
/** One line of small facts that wraps */
export const facts = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "4px 10px",
  /** Two links side by side each reach past their words, so a phone keeps them apart */
  "@media": { [STACKED]: { selectors: { "&:has(a + a)": { columnGap: 16 } } } },
});

const surface = style({
  background: vars.panel,
  borderRadius: SHEET,
  boxShadow: `0 0 0 1px ${vars.edge}, 0 1px 2px ${vars.near}`,
  "@media": { [FORCED]: { border: FORCED_EDGE } },
});
export const card = style([
  surface,
  {
    display: "flex",
    flexDirection: "column",
    gap: 20,
    padding: PAD,
    "@media": { [STACKED]: { padding: `18px ${PAD_STACKED}px` } },
  },
]);
/** A sheet that waits for the user stands nearer than the rest */
export const cardForYou = style([
  card,
  {
    boxShadow: `0 0 0 1px ${vars.edge}, 0 2px 4px ${vars.near}, 0 20px 44px -22px ${vars.far}`,
  },
]);
/** What lies on a sheet: one tinted surface inside one hairline, its picture part of it */
export const tile = style({
  position: "relative",
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  margin: 0,
  overflow: "clip",
  background: vars.well,
  borderRadius: TILE,
  /** Over the picture, which reaches the tile's edges */
  "::after": {
    content: "",
    position: "absolute",
    inset: 0,
    border: `1px solid ${vars.edge}`,
    borderRadius: "inherit",
    pointerEvents: "none",
  },
});
/** The end of a tile that is all picture, from edge to edge */
export const flush = style({ display: "flex", flexDirection: "column", flex: 1, minWidth: 0 });

/** Rows on one sheet. The line between two starts where their words start */
export const rows = style([surface, { overflow: "clip" }]);
export const row = style({
  position: "relative",
  padding: `18px ${PAD}px`,
  selectors: {
    "& + &::before": {
      content: "",
      position: "absolute",
      inset: `0 ${PAD}px auto`,
      height: 1,
      background: vars.line,
    },
  },
  "@media": {
    [STACKED]: {
      padding: `16px ${PAD_STACKED}px`,
      selectors: { "& + &::before": { left: PAD_STACKED, right: PAD_STACKED } },
    },
  },
});
export const rowText = style({ flex: 1, minWidth: 0 });
export const rowTitle = style({ fontWeight: 600, letterSpacing: "-.008em", textWrap: "pretty" });

/** In the middle of all the room there is, which only a wide window's column knows by itself */
export const empty = style({
  flex: 1,
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  padding: "24px 24px 32px",
  textAlign: "center",
  "@media": {
    [STACKED]: {
      minHeight: "calc(100dvh - 160px - env(safe-area-inset-top) - env(safe-area-inset-bottom))",
    },
  },
});
export const emptyTitle = style({
  display: "block",
  marginBottom: 6,
  fontSize: 26,
  lineHeight: 1.2,
  fontWeight: 700,
  letterSpacing: "-.02em",
});
export const emptyText = style({ maxWidth: 420, color: vars.soft, textWrap: "balance" });
