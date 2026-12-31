/** Below this the page is one column, with its tabs along the bottom edge */
export const STACKED = "(max-width: 900px)";
/** One line for the run, the tabs and the settings, with no room for the words it can spare */
export const TIGHT = "(min-width: 901px) and (max-width: 1100px)";
/** High contrast drops every ground and shadow, so an edge or a pick needs a line of its own */
export const FORCED = "(forced-colors: active)";
/** The system's own line around a surface or a control, and the one around what is picked */
export const FORCED_EDGE = "1px solid";
export const FORCED_PICK = "2px solid Highlight";
