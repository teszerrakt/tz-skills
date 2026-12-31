import { globalStyle, style } from "@vanilla-extract/css";
import { GUTTER, PHONE_SIDE, TO_MAIN } from "./app.css";
import { FORCED, FORCED_EDGE, FORCED_PICK, STACKED, TIGHT } from "./breakpoint";
import { SETTLE } from "./motion";
import { CONTROL, SHEET, TILE } from "./shape";
import { vars } from "./theme.css";
import { press } from "./ui/controls.css";

const HEIGHT = 64;
const TOUCH = 44;
const INLINE = "inline-flex";
const GAP = 16;
const FADE = 10;
/** What an open menu leaves free between the header and the bottom edge */
const CLEAR = 12;

export const header = style({
  position: "relative",
  zIndex: 10,
  flex: "none",
  display: "flex",
  alignItems: "center",
  gap: GAP,
  height: HEIGHT,
  padding: `0 ${GUTTER}`,
  background: vars.bg,
  /** Sheets fade as they scroll under it */
  "::after": {
    content: "",
    position: "absolute",
    inset: `100% 0 -${FADE}px`,
    background: `linear-gradient(${vars.bg}, transparent)`,
    pointerEvents: "none",
  },
  "@media": {
    [STACKED]: {
      position: "sticky",
      top: 0,
      gap: 8,
      height: "auto",
      padding: `calc(6px + env(safe-area-inset-top)) calc(${PHONE_SIDE} + 6px) 6px`,
    },
  },
});
/** As wide as the rail whatever the run is called, so the tabs start over the sheets while they fit */
export const start = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
  flex: `0 1 ${TO_MAIN - GAP}px`,
  minWidth: 0,
  "@media": { [STACKED]: { flex: 1 } },
});
export const end = style({
  display: "flex",
  alignItems: "center",
  justifyContent: "flex-end",
  gap: 14,
  flex: "1 0 auto",
  "@media": { [STACKED]: { flex: "none", gap: 4 } },
});
export const brand = style({
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 17,
  fontWeight: 800,
  letterSpacing: "-.01em",
  "@media": { [STACKED]: { display: "none" }, [TIGHT]: { display: "none" } },
});

export const menuButton = style([
  press,
  {
    display: INLINE,
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height: 40,
    padding: "0 12px",
    marginRight: -12,
    fontSize: 14.5,
    fontWeight: 600,
    color: vars.ink,
    background: "transparent",
    border: 0,
    borderRadius: CONTROL,
    whiteSpace: "nowrap",
    cursor: "pointer",
    selectors: { "&:hover, &[data-open]": { background: vars.fill } },
    "@media": {
      [STACKED]: { height: TOUCH, minWidth: TOUCH, marginRight: -8, padding: "0 10px" },
    },
  },
]);
export const runButton = style([
  menuButton,
  {
    justifyContent: "flex-start",
    gap: 10,
    height: 48,
    minWidth: 120,
    marginRight: 0,
    padding: "0 10px",
    textAlign: "left",
    "@media": {
      [STACKED]: {
        minWidth: 0,
        height: "auto",
        minHeight: 48,
        marginLeft: -8,
        padding: "4px 8px",
      },
      [TIGHT]: { marginLeft: -10 },
    },
  },
]);
/** Its smaller letters would stand a pixel under the words beside them */
export const connection = style({ display: INLINE, marginBottom: 2 });
/** What a phone leaves out while all is well. A tight header keeps the mark alone */
export const connected = style({ "@media": { [STACKED]: { display: "none" } } });
globalStyle(`${connected} > span > span`, {
  "@media": {
    [TIGHT]: {
      position: "absolute",
      width: 1,
      height: 1,
      overflow: "hidden",
      clipPath: "inset(50%)",
    },
  },
});
/** Words with no room on a phone or in a tight header. The button's label says them */
export const wideOnly = style({
  "@media": { [STACKED]: { display: "none" }, [TIGHT]: { display: "none" } },
});
/** The run's id over its title */
export const runName = style({
  display: "flex",
  flexDirection: "column",
  minWidth: 0,
  lineHeight: 1.35,
});
export const runNameTop = style({ display: "flex", alignItems: "baseline", gap: 8 });
export const runId = style({
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  fontWeight: 700,
});
/** Left out where the title stands as the heading right under it */
export const runNameTitle = style({
  display: "none",
  overflow: "hidden",
  textOverflow: "ellipsis",
  fontSize: 13,
  fontWeight: 400,
  color: vars.soft,
  /** A phone gives a long title a second line */
  "@media": {
    [STACKED]: { display: "block", whiteSpace: "normal", textWrap: "balance", lineHeight: 1.25 },
  },
});

const popup = style({
  width: 392,
  maxWidth: "calc(100vw - 20px)",
  color: vars.ink,
  background: vars.menu,
  border: 0,
  borderRadius: SHEET,
  boxShadow: `0 0 0 1px ${vars.menuEdge}, 0 2px 6px ${vars.near}, 0 24px 56px -12px ${vars.far}`,
  /** Grows out of the control that opened it, and goes back into it */
  transformOrigin: "var(--transform-origin)",
  transition: `scale ${SETTLE}, opacity 160ms ease-out`,
  selectors: {
    "&[data-starting-style]": { scale: "0.9", opacity: 0 },
    "&[data-ending-style]": { scale: "0.96", opacity: 0, transitionDuration: "140ms" },
  },
  "@media": { [FORCED]: { border: FORCED_EDGE } },
});
export const runList = style([popup, { maxHeight: "60vh", overflow: "auto", padding: 8 }]);
export const runListHead = style({
  padding: "8px 14px 6px",
  fontSize: 13,
  fontWeight: 600,
  color: vars.dim,
});
export const runItem = style({
  display: "block",
  padding: "10px 14px",
  borderRadius: TILE,
  cursor: "pointer",
  outline: "none",
  selectors: { "&[data-highlighted]": { background: vars.menuPick } },
  "@media": {
    [FORCED]: {
      selectors: { "&[data-highlighted]": { outline: FORCED_PICK, outlineOffset: -2 } },
    },
  },
});
export const runItemTop = style({
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 15,
  fontWeight: 600,
});
export const runItemTitle = style({
  marginTop: 1,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 13,
  letterSpacing: 0,
  color: vars.soft,
});
export const runItemUntitled = style([runItemTitle, { color: vars.dim }]);

export const settingsBox = style([
  popup,
  {
    /** The header it hangs from never scrolls away, so in a short window it scrolls itself */
    maxHeight: `calc(100dvh - ${HEIGHT + CLEAR}px)`,
    overflowY: "auto",
    overscrollBehavior: "contain",
    padding: 20,
    fontSize: 14,
    /** The popover hides itself while closed, so only an open one may set display */
    selectors: { "&[data-open]": { display: "flex", flexDirection: "column", gap: 22 } },
  },
]);
export const setting = style({ display: "flex", flexDirection: "column", gap: 10 });
export const settingName = style({ fontSize: 15, fontWeight: 600, letterSpacing: "-.008em" });
export const themes = style({ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 8 });
export const theme = style([
  press,
  {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 72,
    border: 0,
    borderRadius: TILE,
    background: vars.well,
    boxShadow: `inset 0 0 0 1px ${vars.edge}`,
    color: vars.soft,
    fontWeight: 600,
    cursor: "pointer",
    selectors: {
      "&:hover": { color: vars.ink, background: vars.hover },
      "&[data-checked]": { color: vars.ink, boxShadow: `inset 0 0 0 2px ${vars.ink}` },
    },
    "@media": {
      [FORCED]: {
        border: FORCED_EDGE,
        selectors: { "&[data-checked]": { outline: FORCED_PICK, outlineOffset: -2 } },
      },
    },
  },
]);
export const profilesText = style({ flex: "none", font: `12.5px/1.5 ${vars.mono}` });
