import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Tone } from "../model/status";
import { Boat } from "./boat";
import { BOAT, course, legTone, moored, sailed } from "./course.css";

/** The run as a stretch of water: a leg per ticket, the merged ones first, and the boat at their end */
export function Course(props: { merged: number; tones: (Tone | "none")[] }): JSX.Element {
  const here = () => Math.max(0, props.merged - 1);
  return (
    <div class={course} aria-hidden="true">
      <For each={props.tones} keyed={false}>
        {(tone, index) => (
          <span class={legTone[tone()]}>
            <Show when={index === here()}>
              <span class={props.merged > 0 ? sailed : moored}>
                <Boat size={BOAT} />
              </span>
            </Show>
          </span>
        )}
      </For>
    </div>
  );
}
