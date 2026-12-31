import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const BOAT = 24;
const WATER = 6;

export const course = style({ display: "flex", gap: 3, paddingTop: BOAT - 1 });
const leg = style({
  position: "relative",
  flex: 1,
  height: WATER,
  borderRadius: 2,
  transition: "background-color .3s",
  /** It is all ground, which high contrast would drop */
  forcedColorAdjust: "none",
});
export const legTone = styleVariants({
  none: [leg, { background: vars.track }],
  ok: [leg, { background: vars.okMark }],
  you: [leg, { background: vars.youMark }],
  bad: [leg, { background: vars.badMark }],
  wait: [leg, { background: vars.dim }],
  run: [leg, { background: vars.runMark }],
});
const place = style({ position: "absolute", bottom: WATER - 1, color: vars.ink });
/** Before the first merge it lies at the start, and then at the end of the last leg it sailed */
export const moored = style([place, { left: 0 }]);
export const sailed = style([place, { right: 0 }]);
