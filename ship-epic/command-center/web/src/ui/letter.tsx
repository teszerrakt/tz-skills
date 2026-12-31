import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { letter as letterAt } from "../model/questions";
import { Mark } from "./icons";
import { advised, letter, letterPicked, reason, spoken } from "./letter.css";

/** What an option is called, drawn as the pop-up at the corner of the screen draws it */
export function Letter(props: { index: number; isRecommended: boolean }): JSX.Element {
  return <span class={props.isRecommended ? letterPicked : letter}>{letterAt(props.index)}</span>;
}

/** The spark by the option the asker would pick, with the reason where a phone has no other line for it */
export function Recommended(props: { because?: string }): JSX.Element {
  return (
    <span class={advised} title="Recommended">
      <Mark name="spark" />
      <span class={spoken}>Recommended</span>
      <Show when={props.because}>{(text) => <span class={reason}>{text()}</span>}</Show>
    </span>
  );
}
