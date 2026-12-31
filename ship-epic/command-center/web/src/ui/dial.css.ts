import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const DIAL = 34;

export const dial = style({ position: "relative", width: DIAL, height: DIAL });
export const ring = style({ display: "block", width: DIAL, height: DIAL, rotate: "-90deg" });
export const tick = styleVariants({
  none: { stroke: vars.track },
  wait: { stroke: vars.dim },
  ok: { stroke: vars.okMark },
  run: { stroke: vars.runMark },
  you: { stroke: vars.youMark },
  bad: { stroke: vars.badMark },
});
const seat = style({ position: "absolute", inset: 0, display: "grid", placeItems: "center" });
export const mark = styleVariants({
  none: [seat, { color: vars.dim }],
  wait: [seat, { color: vars.dim }],
  ok: [seat, { color: vars.okMark }],
  run: [seat, { color: vars.runMark }],
  you: [seat, { color: vars.youMark }],
  bad: [seat, { color: vars.badMark }],
});
