import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { vars } from "./theme.css";

const PLACE = 32;

export const line = style({
  display: "grid",
  gridTemplate: `"place text status" / auto minmax(0, 1fr) auto`,
  alignItems: "center",
  rowGap: 6,
  "@media": {
    [STACKED]: { gridTemplate: `"place text" "place status" / auto minmax(0, 1fr)` },
  },
});
/** Its place in the order, as a round seat */
export const place = style({
  gridArea: "place",
  width: PLACE,
  height: PLACE,
  color: vars.dim,
  fontSize: 24,
  lineHeight: `${PLACE}px`,
  fontWeight: 800,
  letterSpacing: "-.02em",
  selectors: { "&:empty": { display: "none" } },
  "@media": { [STACKED]: { alignSelf: "start" } },
});
export const text = style({ gridArea: "text", display: "flex", flexDirection: "column", gap: 3 });
export const status = style({
  gridArea: "status",
  marginLeft: 16,
  "@media": { [STACKED]: { marginLeft: 0 } },
});
