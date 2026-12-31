/** What a state means for the user: fine, moving, needs you, waiting on something else, or broken */
export type Tone = "ok" | "run" | "you" | "wait" | "bad";

export interface Status {
  word: string;
  tone: Tone;
  /** What to draw instead of the tone's own mark, where the word means something narrower */
  mark?: "alert" | "dash" | "pencil";
}

/** The parts that are not empty, on one line */
export function joined(parts: (string | false | undefined)[]): string {
  return parts.filter((part) => part !== undefined && part !== false && part !== "").join(" · ");
}
