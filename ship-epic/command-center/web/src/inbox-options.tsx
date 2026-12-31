import { For, Match, Show, Switch } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import {
  box,
  boxes,
  boxLetter,
  boxName,
  boxPick,
  boxShown,
  boxText,
  optionDetail,
  picked,
} from "./inbox-options.css";
import { Tradeoffs } from "./inbox-tradeoffs";
import { letter, whyPick } from "./model/questions";
import { past } from "./store/view";
import {
  btn,
  btnMain,
  ExhibitBody,
  flush,
  Letter,
  option,
  options,
  Recommended,
  rowText,
  Words,
} from "./ui";
import type { Exhibit, Question } from "./wire";

interface OptionsProps {
  question: Question;
  onPick: (choice: string) => void;
}

function shows(exhibit: Exhibit): boolean {
  const { image, quote, code, diff, json, table, html } = exhibit;
  return [image, quote, code, diff, json, table, html].some((shown) => shown !== undefined);
}

function OptionButton(props: {
  index: number;
  option: Question["options"][number];
  isRecommended: boolean;
  onPick: () => void;
}): JSX.Element {
  return (
    <Button
      class={[option, { [picked]: props.isRecommended }]}
      disabled={past() !== null}
      onClick={props.onPick}
    >
      <Letter index={props.index} isRecommended={props.isRecommended} />
      <span class={rowText}>
        <div>{props.option.label}</div>
        <Show when={props.isRecommended}>
          <Recommended />
        </Show>
        <Show when={props.option.detail}>
          <div class={optionDetail}>
            <Words text={props.option.detail} />
          </div>
        </Show>
      </span>
    </Button>
  );
}

/** The answers to pick from, the asker's own pick marked */
function OptionList(props: { question: Question; onPick: (choice: string) => void }): JSX.Element {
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

function PickButton(props: OptionsProps & { index: number }): JSX.Element {
  const isRecommended = () => props.index === props.question.recommended;
  return (
    <Button
      class={isRecommended() ? btnMain : btn}
      disabled={past() !== null}
      onClick={() => {
        props.onPick(props.question.options[props.index]?.label ?? "");
      }}
    >
      Pick {letter(props.index)}
    </Button>
  );
}

/** Side by side, each with what it would look like */
function Boxes(props: OptionsProps): JSX.Element {
  return (
    <div class={boxes}>
      <For each={props.question.options}>
        {(choice, index) => (
          <div class={[box, { [picked]: index() === props.question.recommended }]}>
            <span class={boxLetter}>
              <Letter index={index()} isRecommended={index() === props.question.recommended} />
            </span>
            <div class={boxName}>
              {choice.label}
              <Show when={index() === props.question.recommended}>
                <Recommended because={whyPick(props.question)} />
              </Show>
            </div>
            <div class={boxText}>
              <Words text={choice.detail} />
            </div>
            <div class={[flush, boxShown]}>
              <ExhibitBody exhibit={choice} name={choice.label} />
            </div>
            <div class={boxPick}>
              <PickButton {...props} index={index()} />
            </div>
          </div>
        )}
      </For>
    </div>
  );
}

/** The answers to pick from, drawn the way the card gives them */
export function QuestionOptions(props: OptionsProps): JSX.Element {
  const first = () => props.question.options[0];
  return (
    <Switch fallback={<OptionList {...props} />}>
      <Match when={props.question.options.some((choice) => shows(choice))}>
        <Boxes {...props} />
      </Match>
      <Match when={first()?.facts}>
        <Tradeoffs
          question={props.question}
          pick={(index) => <PickButton {...props} index={index} />}
        />
      </Match>
    </Switch>
  );
}
