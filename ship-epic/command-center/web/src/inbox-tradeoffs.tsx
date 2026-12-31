import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  advised,
  body,
  brief,
  frame,
  head,
  headCell,
  name,
  named,
  pick,
  row,
  says,
  table,
  value,
} from "./inbox-tradeoffs.css";
import { Letter, Recommended, Words } from "./ui";
import type { Question } from "./wire";

const BRIEF = 12;
const isBrief = (text = "") => text.length <= BRIEF;

function OptionName(props: { index: number; label: string; isRecommended: boolean }): JSX.Element {
  return (
    <div class={named}>
      <Letter index={props.index} isRecommended={props.isRecommended} />
      <div>
        {props.label}
        <Show when={props.isRecommended}>
          <Recommended />
        </Show>
      </div>
    </div>
  );
}

/** Choices that are prose: a row each, or a block each where the columns do not fit */
export function Tradeoffs(props: {
  question: Question;
  pick: (index: number) => JSX.Element;
}): JSX.Element {
  const columns = () => Object.keys(props.question.options[0]?.facts ?? {});
  return (
    <div class={frame}>
      <table class={table}>
        <thead class={head}>
          <tr>
            <For each={["Option", ...columns(), "What you get", ""]}>
              {(column) => <th class={headCell}>{column}</th>}
            </For>
          </tr>
        </thead>
        <tbody class={body}>
          <For each={props.question.options}>
            {(choice, index) => (
              <tr class={[row, { [advised]: index() === props.question.recommended }]}>
                <td class={name}>
                  <OptionName
                    index={index()}
                    label={choice.label}
                    isRecommended={index() === props.question.recommended}
                  />
                </td>
                <For each={columns()}>
                  {(column) => (
                    <td
                      class={[value, { [brief]: isBrief(choice.facts?.[column]) }]}
                      data-column={column}
                    >
                      <Words text={choice.facts?.[column] ?? ""} />
                    </td>
                  )}
                </For>
                <td class={says}>
                  <Words text={choice.detail} />
                </td>
                <td class={pick}>{props.pick(index())}</td>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}
