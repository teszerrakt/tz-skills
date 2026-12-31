import { style } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { vars } from "./theme.css";

const CONTROL = 32;

export const header = style({
  position: "relative",
  zIndex: 10,
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: 16,
  padding: "14px 32px",
  borderBottom: `1px solid ${vars.line}`,
  "@media": { [STACKED]: { padding: "14px 16px" } },
});
export const brand = style({
  fontFamily: vars.mono,
  fontSize: 14,
  fontWeight: 500,
  letterSpacing: ".04em",
});
export const divider = style({ width: 1, height: 18, background: vars.line });

export const place = style({
  display: "flex",
  alignItems: "center",
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  fontSize: 13,
  color: vars.soft,
});
export const placePart = style({
  display: "flex",
  alignItems: "center",
  gap: 7,
  height: CONTROL - 2,
  padding: "0 12px",
  selectors: { "& + &": { borderLeft: `1px solid ${vars.line}` } },
});

export const menuButton = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  height: CONTROL,
  maxWidth: "min(420px, 60vw)",
  padding: "0 10px 0 12px",
  fontSize: 13,
  fontWeight: 500,
  color: vars.ink,
  background: "transparent",
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  cursor: "pointer",
  selectors: { "&:hover, &[data-open]": { borderColor: vars.dim } },
});
export const runName = style({
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
});
export const runId = style({ font: `500 12.5px/1 ${vars.mono}` });

const popup = style({
  width: 380,
  maxWidth: "90vw",
  background: vars.panel,
  color: vars.ink,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
  boxShadow: `0 12px 32px ${vars.shadow}`,
});
export const runList = style([popup, { maxHeight: "60vh", overflow: "auto", padding: 6 }]);
export const runListHead = style({
  padding: "8px 10px 6px",
  font: `12px/1 ${vars.mono}`,
  color: vars.dim,
});
export const runItem = style({
  display: "block",
  padding: "9px 10px",
  borderRadius: 6,
  cursor: "pointer",
  outline: "none",
  selectors: {
    "&[data-selected]": { background: vars.raised },
    "&[data-highlighted]": { background: vars.hover },
  },
});
export const runItemTop = style({
  display: "flex",
  alignItems: "center",
  gap: 8,
  font: `500 12.5px/1.4 ${vars.mono}`,
});
export const runItemTitle = style({
  marginTop: 2,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 13,
  color: vars.soft,
});
export const runItemUntitled = style([runItemTitle, { color: vars.dim, fontStyle: "italic" }]);

export const profilesBox = style([
  popup,
  {
    padding: 14,
    fontSize: 13,
    /** The popover hides itself while closed, so only an open one may set display */
    selectors: { "&[data-open]": { display: "flex", flexDirection: "column", gap: 10 } },
  },
]);
export const profilesText = style({ flex: "none", font: `12.5px/1.5 ${vars.mono}` });

export const popups = style({
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
  padding: "4px 2px",
  fontSize: 13,
  fontWeight: 500,
  color: vars.soft,
  cursor: "pointer",
  selectors: { "&:has([data-checked])": { color: vars.ink } },
});
export const track = style({
  position: "relative",
  flex: "none",
  width: 32,
  height: 18,
  padding: 0,
  border: 0,
  borderRadius: 999,
  background: vars.line,
  cursor: "pointer",
  transition: "background .15s",
  selectors: { "&[data-checked]": { background: vars.ok } },
});
export const thumb = style({
  position: "absolute",
  top: 2,
  left: 2,
  width: 14,
  height: 14,
  borderRadius: "50%",
  background: vars.soft,
  transition: "left .15s, background .15s",
  selectors: { "&[data-checked]": { left: 16, background: vars.onInk } },
});
