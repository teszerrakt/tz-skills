import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Tone } from "../model/status";
import { bar, review, segmentTone } from "./segments.css";

/** A row of coloured segments. The words beside it say the same, so screen readers skip it */
export function Segments(props: {
  tones: (Tone | "none")[];
  review?: Tone;
  tall?: boolean;
}): JSX.Element {
  return (
    <div class={bar} data-tall={props.tall === true ? "" : undefined} aria-hidden="true">
      <For each={props.tones} keyed={false}>
        {(tone) => <div class={segmentTone[tone()]} />}
      </For>
      <Show when={props.review}>{(tone) => <div class={[segmentTone[tone()], review]} />}</Show>
    </div>
  );
}
