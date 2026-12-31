import { globalStyle } from "@vanilla-extract/css";
import { vars } from "./theme.css";

globalStyle("*", { boxSizing: "border-box" });
globalStyle("[hidden]", { display: "none !important" });
globalStyle("html, body, #app", { height: "100%" });
globalStyle("body", {
  margin: 0,
  background: vars.bg,
  color: vars.ink,
  font: `14px/1.5 ${vars.sans}`,
  WebkitFontSmoothing: "antialiased",
});
globalStyle("a", { color: vars.run, textDecoration: "none" });
globalStyle("a:hover", { textDecoration: "underline" });
globalStyle("button, textarea", { font: "inherit" });
globalStyle(":is(button, textarea, a):focus-visible", {
  outline: `2px solid ${vars.run}`,
  outlineOffset: 2,
});
