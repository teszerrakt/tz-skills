import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const bar = style({ display: "flex", gap: 3 });

const segment = style({
  flex: 1,
  height: 8,
  borderRadius: 2,
  background: vars.track,
  transition: "background-color .3s",
  /** It is all ground, which high contrast would drop */
  forcedColorAdjust: "none",
});
export const segmentTone = styleVariants({
  none: [segment],
  ok: [segment, { background: vars.okMark }],
  you: [segment, { background: vars.youMark }],
  bad: [segment, { background: vars.badMark }],
  wait: [segment, { background: vars.dim }],
  run: [segment, { background: vars.runMark }],
});

/** The review after the last step, set apart from the steps */
export const review = style({ flex: "0 0 18%", marginLeft: 8 });
