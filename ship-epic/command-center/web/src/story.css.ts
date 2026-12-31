import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { TILE } from "./shape";
import { vars } from "./theme.css";

export const back = style({ alignSelf: "flex-start", padding: "0 16px 0 12px" });
export const ask = style({
  display: "flex",
  flexFlow: "row wrap",
  alignItems: "center",
  gap: 8,
  padding: "10px 10px 10px 16px",
  background: vars.youGround,
  borderRadius: TILE,
});
export const askText = style({
  flex: "1 1 240px",
  padding: "6px 0",
  fontSize: 17,
  lineHeight: 1.3,
  fontWeight: 600,
  letterSpacing: "-.012em",
});
/** An id nobody reads out. Whole in its title where a phone cuts it */
export const sessionId = style({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
/** As wide as the question over it, once it no longer fits beside it */
export const askButton = style({ "@media": { [STACKED]: { flex: "1 0 auto" } } });
