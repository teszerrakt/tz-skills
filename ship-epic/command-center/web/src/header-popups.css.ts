import { style } from "@vanilla-extract/css";
import { FORCED, FORCED_EDGE } from "./breakpoint";
import { SETTLE, TINT } from "./motion";
import { vars } from "./theme.css";

export const popups = style({
  display: "flex",
  alignItems: "center",
  gap: 16,
  cursor: "pointer",
});
export const popupsText = style({ flex: 1 });
export const track = style({
  position: "relative",
  flex: "none",
  width: 44,
  height: 26,
  padding: 0,
  border: 0,
  borderRadius: 13,
  background: vars.dim,
  cursor: "pointer",
  transition: `background-color ${TINT}`,
  selectors: { "&[data-checked]": { background: vars.ink } },
  "@media": {
    [FORCED]: { outline: FORCED_EDGE, selectors: { "&[data-checked]": { outlineWidth: 3 } } },
  },
});
export const thumb = style({
  position: "absolute",
  top: 3,
  left: 3,
  width: 20,
  height: 20,
  borderRadius: 10,
  background: vars.panel,
  transition: `translate ${SETTLE}`,
  selectors: { "&[data-checked]": { translate: "18px 0" } },
  "@media": { [FORCED]: { background: "ButtonText", forcedColorAdjust: "none" } },
});
