import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { TILE } from "./shape";
import { vars } from "./theme.css";
import { press } from "./ui/controls.css";
import { DIAL } from "./ui/dial.css";

const GAP = 12;
/** How far a row's ground reaches past its words */
const OUT = 10;
const ROW = 8;
const ROW_STACKED = 11;
const LINE = 2;
/** Between a ring and the line that leaves it */
const APART = 3;
const thread = {
  content: "",
  position: "absolute",
  left: OUT + (DIAL - LINE) / 2,
  width: LINE,
  borderRadius: 1,
  background: vars.track,
} as const;

export const panel = style({ display: "flex", flexDirection: "column", gap: 18 });
export const about = style({ display: "flex", flexDirection: "column", gap: 6 });
export const title = style({
  margin: 0,
  fontSize: 22,
  lineHeight: 1.16,
  fontWeight: 700,
  letterSpacing: "-.02em",
  textWrap: "balance",
  "@media": { [STACKED]: { fontSize: 28 } },
});
export const aboutText = style({ fontSize: 14, lineHeight: 1.42, color: vars.soft });
export const progress = style({ display: "flex", flexDirection: "column", gap: 10 });
export const merged = style({ fontSize: 16, lineHeight: 1, fontWeight: 500, color: vars.soft });
export const mergedCount = style({
  fontSize: 26,
  fontWeight: 800,
  marginRight: 3,
  letterSpacing: "-.03em",
  color: vars.ink,
});
export const stopped = style({ alignSelf: "flex-start", minHeight: 28, padding: "2px 10px" });

export const part = style({ display: "flex", flexDirection: "column", gap: 8 });
export const partName = style({ margin: 0, fontSize: 14, lineHeight: 1.4, fontWeight: 700 });
export const details = style({
  display: "grid",
  gridTemplateColumns: "max-content minmax(0, 1fr)",
  alignItems: "baseline",
  gap: "6px 16px",
  margin: 0,
  fontSize: 13.5,
});
export const detailName = style({ color: vars.dim });
export const detailValue = style({ margin: 0, color: vars.soft, overflowWrap: "anywhere" });
export const later = style({
  display: "flex",
  flexDirection: "column",
  gap: 8,
  margin: 0,
  padding: 0,
  listStyle: "none",
  fontSize: 13.5,
  lineHeight: 1.42,
  color: vars.soft,
});

/** The rows' ground reaches past the text around them, so their words line up with it */
export const tickets = style({ display: "flex", flexDirection: "column", margin: `0 -${OUT}px` });
export const nobody = style({ padding: `0 ${OUT}px`, fontSize: 14 });
/** It stands beside the line from one ticket to the next, which goes on through it */
export const groupName = style({
  position: "relative",
  padding: `0 0 2px ${OUT + DIAL + GAP}px`,
  fontSize: 13,
  lineHeight: "20px",
  color: vars.dim,
  selectors: {
    "&:not(:first-child)::before": { ...thread, top: -LINE, bottom: APART - ROW },
    "[data-merged] + &::before": { background: vars.okMark },
  },
});
export const ticket = style([
  press,
  {
    position: "relative",
    display: "grid",
    gridTemplateColumns: `${DIAL}px minmax(0, 1fr)`,
    alignItems: "start",
    columnGap: GAP,
    width: "100%",
    padding: `${ROW}px ${OUT}px`,
    textAlign: "left",
    color: "inherit",
    background: "transparent",
    border: 0,
    borderRadius: TILE,
    cursor: "pointer",
    selectors: {
      "&:hover": { background: vars.hover },
      "&[data-open]": { background: vars.raised, boxShadow: `0 0 0 1px ${vars.edge}` },
      "&:active:not([data-disabled])": { scale: "0.99" },
      "&:not(:last-child)::after": { ...thread, top: ROW + DIAL + APART, bottom: APART - ROW },
      "&[data-merged]::after": { background: vars.okMark },
    },
    "@media": {
      [STACKED]: {
        paddingTop: ROW_STACKED,
        paddingBottom: ROW_STACKED,
        selectors: {
          "&:not(:last-child)::after": {
            top: ROW_STACKED + DIAL + APART,
            bottom: APART - ROW_STACKED,
          },
        },
      },
    },
  },
]);
export const ticketText = style({ display: "flex", flexDirection: "column", minWidth: 0 });
export const ticketTitle = style({
  fontSize: 14.5,
  fontWeight: 600,
  lineHeight: 1.3,
  letterSpacing: "-.008em",
  textWrap: "pretty",
  "@media": { [STACKED]: { fontSize: 16 } },
});
/** A ticket with nothing left to watch */
export const settled = style([ticketTitle, { fontWeight: 500, color: vars.soft }]);
export const ticketFacts = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 7px",
  fontSize: 13,
  lineHeight: 1.45,
  letterSpacing: 0,
  color: vars.dim,
  "@media": { [STACKED]: { fontSize: 14 } },
});
export const ticketWord = style({ fontWeight: 600 });
/** They wrap as one, so neither is left alone on a line */
export const ticketPace = style({ display: "flex", gap: 5, whiteSpace: "nowrap" });
export const ticketSeen = style({ selectors: { "* + &::before": { content: "'· '" } } });
