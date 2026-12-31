import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const notice = style({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 12,
  padding: "10px 12px 10px 14px",
  background: vars.panel,
  color: vars.soft,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
});
export const noticeName = style({ color: vars.ink, fontWeight: 600 });
export const noticeButton = style({ minHeight: 32 });
