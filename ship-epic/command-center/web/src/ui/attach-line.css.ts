import { style } from "@vanilla-extract/css";

export const line = style({ maxWidth: "100%" });
/** A profile's folder can be longer than a phone is wide, and the button after it has to stay */
export const command = style({ minWidth: 0, overflowWrap: "anywhere" });
export const copy = style({ flex: "none" });
