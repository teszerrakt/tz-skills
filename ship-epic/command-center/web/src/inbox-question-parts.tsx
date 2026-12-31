import { For, Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { optionDetail, optionNumber, recommended } from "./inbox-question-parts.css";
import { ago, clock } from "./model/time";
import { now, tickets } from "./store/view";
import {
  badge,
  facts,
  grow,
  Icon,
  inkText,
  mono,
  option,
  optionName,
  options,
  rowText,
  toneText,
} from "./ui";
import { ORCHESTRATOR_TICKET } from "./wire";
import type { Question } from "./wire";

/** Who asks, about which ticket, and since when */
export function QuestionTop(props: { question: Question }): JSX.Element {
  const isRun = () => props.question.ticket === ORCHESTRATOR_TICKET;
  const title = () => tickets().find((ticket) => ticket.id === props.question.ticket)?.title;
  return (
    <div class={[facts, mono]}>
      <span class={toneText.you}>
        <Icon name="ask" size="large" />
      </span>
      <span class={inkText}>{isRun() ? "Orchestrator" : props.question.ticket}</span>
      <span>{title()}</span>
      <span class={grow} />
      <span>
        asked {clock(props.question.askedAt)} · waiting {ago(props.question.askedAt, now())}
      </span>
    </div>
  );
}

function OptionButton(props: {
  index: number;
  option: Question["options"][number];
  isRecommended: boolean;
  onPick: () => void;
}): JSX.Element {
  return (
    <Button class={[option, { [recommended]: props.isRecommended }]} onClick={props.onPick}>
      <span class={optionNumber}>{props.index + 1}</span>
      <span class={rowText}>
        <div class={optionName}>{props.option.label}</div>
        <Show when={props.option.detail}>
          <div class={optionDetail}>{props.option.detail}</div>
        </Show>
      </span>
      <Show when={props.isRecommended}>
        <span class={badge.run}>Recommended</span>
      </Show>
    </Button>
  );
}

/** The answers to pick from, the asker's own pick marked */
export function QuestionOptions(props: {
  question: Question;
  onPick: (choice: string) => void;
}): JSX.Element {
  return (
    <div class={options}>
      <For each={props.question.options} keyed={(choice) => choice.label}>
        {(choice, index) => (
          <OptionButton
            index={index()}
            option={choice()}
            isRecommended={index() === props.question.recommended}
            onPick={() => {
              props.onPick(choice().label);
            }}
          />
        )}
      </For>
    </div>
  );
}
