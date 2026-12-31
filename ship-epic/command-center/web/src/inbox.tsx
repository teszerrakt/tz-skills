import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { QuestionCard } from "./inbox-question";
import { RulingCard } from "./inbox-ruling";
import { toRule } from "./model/findings";
import { forUser, withOthers } from "./model/questions";
import { past } from "./store/view";
import { Empty, Section } from "./ui";
import type { State } from "./wire";

/** Everything that waits for the user: open questions, then findings nobody works on */
export function Inbox(props: { state: State }): JSX.Element {
  const open = () => forUser(props.state);
  const passed = () => withOthers(props.state);
  const rulings = () => (past() === null ? toRule(props.state) : []);
  return (
    <>
      <For each={open()} keyed={(question) => question.id}>
        {(question) => <QuestionCard question={question()} />}
      </For>
      <Show when={rulings().length > 0}>
        <Section
          title="Findings left open"
          count={rulings().length}
          hint="The ticket is finished. Accept each one for now, or send it back to be fixed."
        />
        <For each={rulings()} keyed={(finding) => `${finding.ticket} ${finding.run} ${finding.id}`}>
          {(finding) => <RulingCard finding={finding()} />}
        </For>
      </Show>
      <Show when={passed().length > 0}>
        <Section
          title="Waiting on others"
          count={passed().length}
          hint="Pick the answer here once you have it."
        />
        <For each={passed()} keyed={(question) => question.id}>
          {(question) => <QuestionCard question={question()} />}
        </For>
      </Show>
      <Show when={open().length + rulings().length + passed().length === 0}>
        <Empty title="Nothing needs you">
          Every ticket can keep going. Your answers are under Decisions, and you can change them
          there.
        </Empty>
      </Show>
    </>
  );
}
