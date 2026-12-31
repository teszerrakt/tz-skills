import { globalStyle, style } from "@vanilla-extract/css";
import { FORCED, FORCED_PICK, STACKED } from "./breakpoint";
import { GLIDE } from "./motion";
import { CONTROL } from "./shape";
import { vars } from "./theme.css";
import { press } from "./ui/controls.css";

const HEIGHT = 40;
const PHONE_ICON = 24;
/** The floating bar's ends are half circles, and so is the pick inside them */
const PHONE_BAR = 64;
const PHONE_INSET = 5;
/** Where the tabs, the run and the settings share one line, but not with icons too */
const NARROW = "(min-width: 901px) and (max-width: 1360px)";

export const tabList = style({
  position: "relative",
  display: "flex",
  gap: 2,
  height: HEIGHT,
  "@media": {
    [STACKED]: {
      position: "fixed",
      inset: "auto 12px max(12px, env(safe-area-inset-bottom))",
      maxWidth: 480,
      height: PHONE_BAR,
      margin: "0 auto",
      padding: PHONE_INSET,
      gap: 0,
      background: vars.menu,
      borderRadius: PHONE_BAR / 2,
      boxShadow: `0 0 0 1px ${vars.menuEdge}, 0 2px 6px ${vars.near}, 0 14px 32px -10px ${vars.far}`,
    },
  },
});
/** Slides under the picked tab, and fades while a ticket's story covers them all */
export const slider = style({
  position: "absolute",
  top: "var(--active-tab-top)",
  left: "var(--active-tab-left)",
  width: "var(--active-tab-width)",
  height: "var(--active-tab-height)",
  background: vars.raised,
  borderRadius: CONTROL,
  boxShadow: `0 0 0 1px ${vars.edge}, 0 1px 2px ${vars.near}`,
  transition: `left ${GLIDE}, width ${GLIDE}, opacity 160ms`,
  selectors: {
    '&[data-activation-direction="none"]': { transition: "none" },
    [`${tabList}:not(:has([data-selected])) &`]: { opacity: 0 },
  },
  "@media": {
    [STACKED]: {
      background: vars.tabPick,
      borderRadius: PHONE_BAR / 2 - PHONE_INSET,
      boxShadow: "none",
    },
  },
});
export const tabButton = style([
  press,
  {
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: 7,
    height: "100%",
    padding: "0 14px",
    border: 0,
    borderRadius: CONTROL,
    background: "transparent",
    color: vars.soft,
    fontSize: 14.5,
    fontWeight: 600,
    whiteSpace: "nowrap",
    cursor: "pointer",
    selectors: { "&:hover, &[data-selected]": { color: vars.ink } },
    "@media": {
      [STACKED]: {
        /** By the length of its word, so the longest is not squeezed into the round end */
        flex: "1 1 auto",
        flexDirection: "column",
        justifyContent: "center",
        gap: 3,
        minWidth: 0,
        padding: 0,
        borderRadius: PHONE_BAR / 2 - PHONE_INSET,
        color: vars.dim,
        fontSize: 11.5,
        lineHeight: 1.2,
        letterSpacing: 0,
      },
      [FORCED]: {
        selectors: { "&[data-selected]": { outline: FORCED_PICK, outlineOffset: -2 } },
      },
    },
  },
]);
globalStyle(`${tabButton} > svg`, {
  "@media": {
    [NARROW]: { display: "none" },
    [STACKED]: { width: PHONE_ICON, height: PHONE_ICON },
  },
});
export const count = style({
  color: vars.dim,
  fontSize: 13,
  fontWeight: 600,
  letterSpacing: 0,
  fontVariantNumeric: "tabular-nums",
  "@media": {
    [STACKED]: {
      position: "absolute",
      top: 3,
      left: "calc(50% + 7px)",
      minWidth: 18,
      padding: "0 5px",
      borderRadius: 9,
      background: vars.fill,
      color: vars.soft,
      fontSize: 12,
      lineHeight: "18px",
      textAlign: "center",
      boxShadow: `0 0 0 2px ${vars.menu}`,
    },
  },
});
export const countForYou = style([
  count,
  {
    minWidth: 20,
    marginRight: -4,
    padding: "0 6px",
    borderRadius: 10,
    background: vars.youFill,
    color: vars.onYou,
    lineHeight: "20px",
    fontWeight: 700,
    textAlign: "center",
    "@media": {
      [STACKED]: {
        minWidth: 18,
        margin: 0,
        padding: "0 5px",
        background: vars.youFill,
        color: vars.onYou,
        lineHeight: "18px",
      },
    },
  },
]);
