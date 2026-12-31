import { style } from "@vanilla-extract/css";
import { vars } from "./theme.css";

const SEAT = 22;
const TIME = 40;
const GAP = 12;
const APART = 1;

export const events = style({ display: "flex", flexDirection: "column", marginTop: 10 });
export const event = style({
  position: "relative",
  display: "grid",
  gridTemplateColumns: `${TIME}px ${SEAT}px minmax(0, 1fr)`,
  gap: GAP,
  paddingBottom: 16,
  selectors: {
    /** The thread from this event's mark to the next one's */
    "&:not(:last-child)::before": {
      content: "",
      position: "absolute",
      top: SEAT + APART,
      bottom: APART,
      left: TIME + GAP + SEAT / 2 - 1,
      width: 2,
      borderRadius: 1,
      background: vars.track,
    },
    "&:last-child": { paddingBottom: 0 },
  },
});
export const eventTime = style({
  fontSize: 13,
  lineHeight: `${SEAT}px`,
  letterSpacing: 0,
});
export const eventMark = style({ display: "grid", placeItems: "center", height: SEAT });
export const eventBody = style({});
export const eventText = style({ display: "block", overflowWrap: "anywhere" });
