import { For } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Status, Tone } from "../model/status";
import { dial, mark, ring, tick } from "./dial.css";
import { Mark } from "./icons";
import { TONE_MARK } from "./parts";

const BOX = 34;
const LINE = 3;
const RADIUS = (BOX - LINE) / 2;
/** One step's share of the ring, and how much of it is drawn */
const SHARE = 10;
const DASH = 6.8;

/** One dash per step around a ticket's state. The words beside it say the same, so screen readers skip it */
export function Dial(props: {
  tone: Tone | "none";
  mark: Status["mark"];
  steps: (Tone | "none")[];
}): JSX.Element {
  const around = () => props.steps.length * SHARE;
  return (
    <span class={dial} aria-hidden="true">
      <svg class={ring} viewBox={`0 0 ${BOX} ${BOX}`} fill="none" stroke-width={LINE}>
        <For each={props.steps} keyed={false}>
          {(tone, index) => (
            <circle
              class={tick[tone()]}
              cx={BOX / 2}
              cy={BOX / 2}
              r={RADIUS}
              pathLength={around()}
              stroke-dasharray={`${DASH} ${around() - DASH}`}
              stroke-dashoffset={-(index * SHARE + (SHARE - DASH) / 2)}
            />
          )}
        </For>
      </svg>
      <span class={mark[props.tone]}>
        <Mark
          name={props.mark ?? TONE_MARK[props.tone === "none" ? "wait" : props.tone]}
          size="large"
        />
      </span>
    </span>
  );
}
