import { style } from "@vanilla-extract/css";

export const tabs = style({ display: "flex", flexDirection: "column", gap: 20 });
export const panel = style({
  selectors: { "&[data-selected]": { display: "flex", flexDirection: "column", gap: 20 } },
});
