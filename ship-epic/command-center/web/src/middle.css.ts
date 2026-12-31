import { keyframes, style } from "@vanilla-extract/css";
import { SETTLE } from "./motion";

/** Comes from the side the slider moved to */
const enter = keyframes({ from: { opacity: 0, transform: "translateX(var(--from, 0))" } });

export const panel = style({
  selectors: {
    "&[data-selected]": {
      flex: "1 0 auto",
      display: "flex",
      flexDirection: "column",
      gap: 12,
      animation: `${enter} ${SETTLE} backwards`,
    },
    '&[data-activation-direction="right"]': { vars: { "--from": "14px" } },
    '&[data-activation-direction="left"]': { vars: { "--from": "-14px" } },
  },
});
