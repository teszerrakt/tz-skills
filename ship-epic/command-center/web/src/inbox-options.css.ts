import { globalStyle, style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { recommendation } from "./inbox.css";
import { vars } from "./theme.css";
import { tile } from "./ui/looks.css";

const SIDE = 16;
/** The letter, the name's first line and the button share one middle, 32px under the tile's top */
const LETTER_TOP = 20;
const NAME_TOP = 21;

export const boxes = style({
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 270px), 1fr))",
  gap: 12,
});
/** What it is and its button stand over its picture, so a tall picture never pushes the button away */
export const box = style([
  tile,
  {
    display: "grid",
    gridTemplateAreas: `"letter name pick" "text text text" "shown shown shown"`,
    gridTemplateColumns: "auto minmax(0, 1fr) auto",
    /** Shares its rows with the tile beside it, so their pictures start on one line */
    gridTemplateRows: "subgrid",
    gridRow: "span 3",
    rowGap: 0,
    alignItems: "start",
  },
]);
/** Warm ground under what the asker would pick. An amber line would bend around its corners */
export const picked = style({
  background: vars.youGround,
  selectors: { "&:hover": { background: vars.youGround } },
});
/** On a phone the picked box says why itself, so the answers start a line higher */
globalStyle(`${recommendation}:has(+ ${boxes} ${picked})`, {
  "@media": { [STACKED]: { display: "none" } },
});
export const boxLetter = style({
  gridArea: "letter",
  display: "flex",
  padding: `${LETTER_TOP}px 12px 0 ${SIDE}px`,
});
export const boxName = style({
  gridArea: "name",
  padding: `${NAME_TOP}px 12px 0 0`,
  fontSize: 17,
  lineHeight: 1.25,
  fontWeight: 700,
  letterSpacing: "-.012em",
});
export const boxPick = style({
  gridArea: "pick",
  display: "grid",
  padding: "12px 12px 0 0",
  "@media": { [STACKED]: { padding: "8px 8px 0 0" } },
});
export const boxText = style({
  gridArea: "text",
  padding: `8px ${SIDE}px 14px`,
  fontSize: 14,
  lineHeight: 1.4,
  color: vars.soft,
  textWrap: "pretty",
});
export const boxShown = style({ gridArea: "shown", alignSelf: "stretch" });

export const optionDetail = style({
  fontSize: 14,
  lineHeight: 1.4,
  fontWeight: 400,
  color: vars.soft,
});
