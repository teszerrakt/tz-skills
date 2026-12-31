import { style } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const boat = style({ display: "block", flex: "none", fill: "currentColor" });
export const jib = style({ fill: vars.runMark });
export const sea = style({ display: "block", width: 176, height: "auto", marginBottom: 20 });
export const waves = style({
  fill: "none",
  stroke: vars.track,
  strokeWidth: 3,
  strokeLinecap: "round",
});
