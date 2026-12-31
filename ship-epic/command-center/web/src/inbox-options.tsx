import { For, Match, Show, Switch } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import {
  box,
  boxes,
  boxText,
  choose,
  optionDetail,
  optionNumber,
  picked,
} from "./inbox-options.css";
import { letter } from "./model/questions";
import {
  badge,
  btn,
  btnMain,
  ExhibitBody,
  option,
  optionName,
  options,
  rowText,
  Table,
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
    <Button class={[option, { [picked]: props.isRecommended }]} onClick={props.onPick}>
      <span class={optionNumber}>{letter(props.index)}</span>
      <span class={rowText}>
        <div class={optionName}>{props.option.label}</div>
        <Show when={props.option.detail}>
          <div class={optionDetail}>
            <Words text={props.option.detail} />
          </div>
        </Show>
      </span>
      <Show when={props.isRecommended}>
        <span class={badge.run}>Recommended</span>
      </Show>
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
      onClick={() => {
        props.onPick(props.question.options[props.index]?.label ?? "");
      }}
    >
      Pick {letter(props.index)}
      {isRecommended() ? " · recommended" : ""}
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
            <b>
              {letter(index())} · {choice.label}
            </b>
            <ExhibitBody exhibit={choice} name={choice.label} />
            <div class={boxText}>
              <Words text={choice.detail} />
            </div>
            <PickButton {...props} index={index()} />
          </div>
        )}
      </For>
    </div>
  );
}

/** Choices that are prose, a row each */
function Tradeoffs(props: OptionsProps): JSX.Element {
  const names = () => Object.keys(props.question.options[0]?.facts ?? {});
  const rows = () =>
    props.question.options.map((choice, index) => [
      `**${letter(index)} · ${choice.label}**`,
      ...names().map((name) => choice.facts?.[name] ?? ""),
      choice.detail,
    ]);
  return (
    <>
      <Table rows={[["Option", ...names(), "What you get"], ...rows()]} />
      <div class={choose}>
        <For each={props.question.options}>
          {(_choice, index) => <PickButton {...props} index={index()} />}
        </For>
      </div>
    </>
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
        <Tradeoffs {...props} />
      </Match>
    </Switch>
  );
}
