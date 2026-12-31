import { keyframes, style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme.css";

export const bar = style({ display: "flex", gap: 3 });

const segment = style({
  flex: 1,
  height: 6,
  borderRadius: 2,
  background: vars.line,
  selectors: { "[data-tall] > &": { height: 8 } },
});
const sweep = keyframes({ to: { transform: "translateX(100%)" } });

export const segmentTone = styleVariants({
  none: [segment],
  ok: [segment, { background: vars.ok }],
  you: [segment, { background: vars.you }],
  bad: [segment, { background: vars.bad }],
  wait: [
    segment,
    { background: `repeating-linear-gradient(135deg, ${vars.dim} 0 2px, ${vars.line} 2px 5px)` },
  ],
  run: [
    segment,
    {
      position: "relative",
      overflow: "hidden",
      background: vars.run,
      "::after": {
        content: "",
        position: "absolute",
        inset: 0,
        background: `linear-gradient(90deg, transparent, ${vars.sweep}, transparent)`,
        transform: "translateX(-100%)",
        animation: `${sweep} 1.6s ease-in-out infinite`,
      },
      "@media": { "(prefers-reduced-motion: reduce)": { "::after": { display: "none" } } },
    },
  ],
});

/** The review after the last step, set apart from the steps */
export const review = style({ flex: "0 0 18%", marginLeft: 8 });
