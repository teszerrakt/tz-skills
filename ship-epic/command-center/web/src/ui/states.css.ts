import { globalStyle, style, styleVariants } from "@vanilla-extract/css";
import { STACKED } from "../breakpoint";
import { CHIP } from "../shape";
import { vars } from "../theme.css";

const INLINE = "inline-flex";

/** Text beside an icon */
export const withIcon = style({ display: INLINE, alignItems: "baseline", gap: 5 });

/** On a phone it takes a finger 44px tall, and its line stays as low as its words */
export const link = style({
  position: "relative",
  "@media": {
    [STACKED]: { "::after": { content: "", position: "absolute", inset: "-13px -8px" } },
  },
});

const badgeBase = style({
  display: INLINE,
  alignItems: "center",
  gap: 5,
  minHeight: 24,
  padding: "2px 8px",
  borderRadius: CHIP,
  fontSize: 12.5,
  lineHeight: 1.25,
  fontWeight: 600,
  letterSpacing: 0,
  whiteSpace: "nowrap",
});
export const badge = styleVariants({
  you: [badgeBase, { color: vars.you, background: vars.youGround }],
  bad: [badgeBase, { color: vars.bad, background: vars.badGround }],
  plain: [badgeBase, { color: vars.soft, background: vars.fill }],
});

const statusBase = style({
  display: INLINE,
  alignItems: "baseline",
  gap: 5,
  fontSize: 13,
  lineHeight: 1.45,
  fontWeight: 600,
  letterSpacing: 0,
});
export const status = styleVariants({
  ok: [statusBase, { color: vars.ok }],
  run: [statusBase, { color: vars.run }],
  bad: [statusBase, { color: vars.bad }],
  wait: [statusBase, { color: vars.dim, fontWeight: 500 }],
  you: [statusBase, { color: vars.you }],
});
/** An icon has no baseline of its own, so it sits on the words' one and drops to their middle */
globalStyle(`:is(${withIcon}, ${statusBase}) > svg`, {
  marginTop: -6,
  transform: "translateY(20%)",
});

/** A tone's colour alone, for text that is no status */
export const toneText = styleVariants({
  ok: { color: vars.ok },
  run: { color: vars.run },
  bad: { color: vars.bad },
  you: { color: vars.you },
  wait: { color: vars.dim },
  none: { color: vars.dim },
});
