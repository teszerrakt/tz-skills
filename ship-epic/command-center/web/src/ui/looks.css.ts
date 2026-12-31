import { style, styleVariants } from "@vanilla-extract/css";
import { vars } from "../theme.css";

const INLINE = "inline-flex";

export const mono = style({ fontFamily: vars.mono, fontSize: 12, color: vars.dim });
export const codeText = style({ fontFamily: vars.mono, fontSize: "0.93em" });
/** Text beside an icon */
export const withIcon = style({ display: INLINE, alignItems: "center", gap: 5 });
export const iconFixed = style({ display: "block", flex: "none" });
export const summary = style({ color: vars.soft });
export const inkText = style({ color: vars.ink });
export const grow = style({ flex: 1 });
export const heading = style({
  margin: 0,
  fontSize: 24,
  lineHeight: 1.2,
  fontWeight: 600,
  letterSpacing: "-.025em",
});

/** The small heading over a group */
export const label = style({
  display: "flex",
  alignItems: "center",
  gap: 8,
  fontSize: 13,
  fontWeight: 500,
  color: vars.dim,
});
export const stack = style({ display: "flex", flexDirection: "column", gap: 10 });
export const stackTight = style([stack, { gap: 6 }]);
/** One line of small facts that wraps */
export const facts = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 });

export const card = style({
  display: "flex",
  flexDirection: "column",
  gap: 14,
  padding: "20px 22px",
  background: vars.panel,
  border: `1px solid ${vars.line}`,
  borderRadius: 8,
});
/** A card that waits for the user */
export const cardForYou = style([card, { borderTop: `2px solid ${vars.you}` }]);
export const row = style([card, { gap: 12, padding: "16px 20px" }]);
export const rowText = style({ flex: 1, minWidth: 0 });
export const rowTitle = style({ fontWeight: 500 });

export const btn = style({
  display: INLINE,
  alignItems: "center",
  justifyContent: "center",
  gap: 7,
  minHeight: 44,
  padding: "0 16px",
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  background: "transparent",
  color: vars.ink,
  fontWeight: 500,
  whiteSpace: "nowrap",
  cursor: "pointer",
  ":hover": { borderColor: vars.ink },
});
export const btnMain = style([
  btn,
  {
    background: vars.ink,
    borderColor: vars.ink,
    color: vars.onInk,
    fontWeight: 600,
    selectors: {
      "&:hover": { opacity: 0.88 },
      "&[data-disabled]": {
        background: "transparent",
        borderColor: vars.line,
        color: vars.dim,
        cursor: "default",
        opacity: 1,
      },
    },
  },
]);
export const btnQuiet = style([btn, { borderColor: "transparent", color: vars.soft }]);
/** A quiet button inside a line of text */
export const btnInline = style([btnQuiet, { minHeight: 28, padding: "0 8px" }]);

export const textBox = style({
  flex: 1,
  minHeight: 44,
  padding: "10px 12px",
  resize: "vertical",
  background: vars.bg,
  color: vars.ink,
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  "::placeholder": { color: vars.dim },
});

export const options = style({ display: "flex", flexDirection: "column", gap: 6 });
export const option = style({
  display: "flex",
  alignItems: "center",
  gap: 12,
  width: "100%",
  minHeight: 46,
  fontWeight: 500,
  padding: "8px 14px",
  textAlign: "left",
  background: vars.raised,
  color: vars.ink,
  border: `1px solid ${vars.line}`,
  borderRadius: 6,
  cursor: "pointer",
  selectors: {
    "&:hover": { borderColor: vars.ink, background: vars.hover },
    "&[data-checked]": { borderColor: vars.ink, background: vars.hover, fontWeight: 600 },
  },
});
export const optionName = style({ fontWeight: 500 });

const badgeBase = style({
  display: INLINE,
  alignItems: "center",
  gap: 5,
  padding: "5px 9px",
  borderRadius: 999,
  font: `600 11px/1 ${vars.mono}`,
  letterSpacing: ".04em",
  whiteSpace: "nowrap",
});
export const badge = styleVariants({
  you: [badgeBase, { color: vars.you, background: vars.youGround }],
  run: [badgeBase, { color: vars.run, background: vars.runGround }],
});

const statusBase = style({
  display: INLINE,
  alignItems: "center",
  gap: 6,
  font: `500 12px/1 ${vars.mono}`,
  whiteSpace: "nowrap",
});
export const status = styleVariants({
  ok: [statusBase, { color: vars.ok }],
  run: [statusBase, { color: vars.run }],
  bad: [statusBase, { color: vars.bad }],
  wait: [statusBase, { color: vars.dim }],
  you: [
    statusBase,
    {
      padding: "4px 9px 4px 7px",
      borderRadius: 999,
      color: vars.you,
      background: vars.youGround,
    },
  ],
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

export const empty = style({
  padding: "36px 28px",
  border: `1px dashed ${vars.line}`,
  borderRadius: 8,
});
export const emptyTitle = style({
  display: "block",
  marginBottom: 4,
  fontSize: 20,
  fontWeight: 700,
  letterSpacing: "-.02em",
});
