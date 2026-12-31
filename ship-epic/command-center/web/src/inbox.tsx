import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { QuestionCard } from "./inbox-question";
import { RulingCard } from "./inbox-ruling";
import { spaced } from "./inbox.css";
import { toRule } from "./model/findings";
import { past } from "./store/view";
import { Empty, Label } from "./ui";
import type { State } from "./wire";

/** Everything that waits for the user: open questions, then findings nobody works on */
export function Inbox(props: { state: State }): JSX.Element {
  const open = () => props.state.questions.filter((question) => question.answer === null);
  const rulings = () => (past() === null ? toRule(props.state) : []);
  return (
    <>
      <For each={open()} keyed={(question) => question.id}>
        {(question) => <QuestionCard question={question()} />}
      </For>
      <Show when={rulings().length > 0}>
        <Label icon="alert" class={open().length > 0 ? spaced : undefined}>
          Findings a reviewer left open · {rulings().length} · accept for now or send back
        </Label>
        <For each={rulings()} keyed={(finding) => `${finding.ticket} ${finding.run} ${finding.id}`}>
          {(finding) => <RulingCard finding={finding()} />}
        </For>
      </Show>
      <Show when={open().length + rulings().length === 0}>
        <Empty title="Nothing needs you.">
          Every worker can keep going. Your answers are under Decisions, and you can change them
          there.
        </Empty>
      </Show>
    </>
  );
}
