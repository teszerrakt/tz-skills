import { style } from "@vanilla-extract/css";
import { FORCED, FORCED_EDGE } from "./breakpoint";
import { TILE } from "./shape";
import { vars } from "./theme.css";
import { arriving } from "./ui/looks.css";

export const notice = style([
  arriving,
  {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: "8px 10px",
    padding: "8px 8px 8px 14px",
    background: vars.panel,
    color: vars.soft,
    borderRadius: TILE,
    boxShadow: `0 0 0 1px ${vars.edge}, 0 1px 2px ${vars.near}`,
    "@media": { [FORCED]: { border: FORCED_EDGE } },
  },
]);
export const noticeName = style({ color: vars.ink, fontWeight: 600 });
export const noticeText = style({ flex: "1 1 200px" });
export const noticeButton = style({ minHeight: 36 });
