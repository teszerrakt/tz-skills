import { globalLayer, globalStyle } from "@vanilla-extract/css";
import { STACKED } from "./breakpoint";
import { vars } from "./theme.css";

/** The parts' own few rules come first, so every rule of the page wins over them */
globalLayer("ui-sdk");

/** This typeface sets its words close. On every element, since an em is inherited as a length */
globalStyle("*", { boxSizing: "border-box", wordSpacing: ".045em" });
globalStyle("[hidden]", { display: "none !important" });
globalStyle("html, body, #app", { height: "100%" });
globalStyle(":root", {
  colorScheme: "light dark",
  scrollbarColor: `${vars.track} transparent`,
  WebkitTapHighlightColor: "transparent",
  /** A phone scrolls the whole page, under a bar at each end */
  "@media": {
    [STACKED]: {
      scrollPaddingTop: "calc(68px + env(safe-area-inset-top))",
      scrollPaddingBottom: "calc(84px + env(safe-area-inset-bottom))",
    },
  },
});
globalStyle(':root[data-theme="light"]', { colorScheme: "light" });
globalStyle(':root[data-theme="dark"]', { colorScheme: "dark" });
globalStyle("body", {
  margin: 0,
  background: vars.bg,
  color: vars.ink,
  font: `400 15px/1.45 ${vars.sans}`,
  WebkitFontSmoothing: "antialiased",
  /** A phone's page never scrolls sideways, so a name too long for a line has to break */
  overflowWrap: "anywhere",
});
globalStyle("a", { color: vars.run, textDecoration: "none" });
globalStyle("a:hover", { textDecoration: "underline", textUnderlineOffset: 3 });
globalStyle("b", { fontWeight: 600 });
globalStyle("button, textarea", { font: "inherit", letterSpacing: "inherit" });
globalStyle("button", { touchAction: "manipulation" });
/** A phone zooms the whole page in when a smaller text box takes focus */
globalStyle("textarea", { "@media": { [STACKED]: { fontSize: "16px !important" } } });
globalStyle(":is(button, textarea, a):focus-visible", {
  outline: `3px solid ${vars.runMark}`,
  outlineOffset: 2,
});
globalStyle("*, ::before, ::after", {
  "@media": {
    "(prefers-reduced-motion: reduce)": {
      animationDuration: "1ms !important",
      transitionDuration: "1ms !important",
      scale: "none !important",
    },
  },
});
