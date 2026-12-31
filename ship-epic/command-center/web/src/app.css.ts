import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { vars } from "./theme.css";

const RAIL = 344;
const AISLE = 16;
const WHOLE = 1680;
/** Where the page's content starts and ends, on a window of any width */
export const GUTTER = `max(20px, calc((100vw - ${WHOLE}px) / 2))`;
/** From the start of the rail to the start of the sheets, so the tabs start over them */
export const TO_MAIN = RAIL + 2 * AISLE;
/** What a phone's page keeps clear at its sides, and above its tab bar */
export const PHONE_SIDE = "max(10px, calc((100% - 720px) / 2))";
const ABOVE_TABS = "calc(104px + env(safe-area-inset-bottom))";

export const page = style({
  display: "flex",
  flexDirection: "column",
  height: "100dvh",
  /** What slides in from the side must not widen a phone's page while it moves */
  "@media": {
    [STACKED]: {
      display: "block",
      height: "auto",
      minHeight: "100dvh",
      overflowX: "clip",
      /** Text fades before it reaches the floating tabs, so none is cut in half beside or below them */
      "::after": {
        content: "",
        position: "fixed",
        inset: "auto 0 0",
        zIndex: 5,
        height: "calc(108px + env(safe-area-inset-bottom))",
        background: `linear-gradient(transparent, ${vars.bg} 62%)`,
        pointerEvents: "none",
      },
    },
  },
});
export const columns = style({
  display: "grid",
  gridTemplateColumns: `calc(${GUTTER} + ${RAIL + AISLE}px) minmax(0, 1fr)`,
  gridTemplateRows: "minmax(0, 1fr)",
  flex: 1,
  minHeight: 0,
  "@media": { [STACKED]: { display: "block" } },
});

/** It holds its hidden words for screen readers, which would else lengthen the whole page */
const scrolls = style({
  position: "relative",
  overflow: "auto",
  overscrollBehavior: "contain",
  scrollPaddingTop: 8,
});
export const rail = style([
  scrolls,
  {
    padding: `12px ${AISLE}px 0 ${GUTTER}`,
    /** The rail scrolls beside the page's own bar, so a second bar would be in the way */
    scrollbarWidth: "none",
    /** Whatever goes on below fades out. At the end the fade lies over nothing */
    "::after": {
      content: "",
      position: "sticky",
      bottom: 0,
      display: "block",
      height: 72,
      background: `linear-gradient(transparent, ${vars.bg} 88%)`,
      pointerEvents: "none",
    },
    "@media": {
      [STACKED]: {
        overflow: "visible",
        padding: `16px calc(${PHONE_SIDE} + 6px) ${ABOVE_TABS}`,
        "::after": { display: "none" },
      },
    },
  },
]);
export const main = style([
  scrolls,
  {
    display: "flex",
    flexDirection: "column",
    gap: 12,
    padding: `8px ${GUTTER} 72px ${AISLE}px`,
    scrollbarWidth: "thin",
    "@media": {
      [STACKED]: { overflow: "visible", padding: `8px ${PHONE_SIDE} ${ABOVE_TABS}` },
    },
  },
]);
/** One of the two columns while a phone shows the other */
export const aside = style({ "@media": { [STACKED]: { display: "none" } } });
