import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

export const typed = style({ display: "flex", gap: 6 });
export const pass = style({ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 });
export const passText = style({ fontSize: 13, color: vars.soft });
