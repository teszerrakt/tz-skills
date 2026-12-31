import { createSignal, For, Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import { Radio, RadioGroup } from "@ui-sdk/solid/radio";
import type { JSX } from "@solidjs/web";
import { actions, form, current, happens } from "./decisions.css";
import { clearDraft, draft } from "./store/drafts";
import { post } from "./store/live";
import { btnMain, btnQuiet, DraftBox, grow, label, mono, option, options } from "./ui";
import type { Decision } from "./wire";

function sendText(picked: string | null, isOver: boolean, ticket: string): string {
  if (picked === null) {
    return "Pick a different answer first";
  }
  return isOver ? "Save as a follow-up" : `Send to ${ticket}`;
}

function WhatHappens(props: { isOver: boolean; ticket: string }): JSX.Element {
  return (
    <div class={happens}>
      <div class={label}>What happens</div>
      {props.isOver
        ? `${props.ticket} is already finished. The old answer stays in the code. Your new answer is saved as a follow-up for a new ticket.`
        : `${props.ticket} is still working. It gets your new answer at its next step and redoes what the old one touched.`}
    </div>
  );
}

function NewAnswer(props: {
  decision: Decision;
  picked: string | null;
  onPick: (choice: string | null) => void;
}): JSX.Element {
  return (
    <RadioGroup
      class={options}
      aria-label="The new answer"
      value={props.picked}
      onValueChange={props.onPick}
    >
      <For each={props.decision.options} keyed={false}>
        {(text) => (
          <Show
            when={text() === props.decision.choice}
            fallback={
              <Radio value={text()} class={option}>
                {text()}
              </Radio>
            }
          >
            <div class={current}>
              <span class={grow}>{text()}</span>
              <span class={mono}>your answer now</span>
            </div>
          </Show>
        )}
      </For>
    </RadioGroup>
  );
}

async function revise(
  id: string,
  change: { choice: string | null; note: string },
  onSaved: () => void,
): Promise<void> {
  if (await post(`/api/decisions/${id}/revise`, change)) {
    onSaved();
  }
}

/** Changes an answer: another option, a reason, and what the change will do */
export function ChangeForm(props: {
  decision: Decision;
  /** Whether nobody is left to read the new answer */
  isOver: boolean;
  onClose: () => void;
}): JSX.Element {
  const [picked, setPicked] = createSignal<string | null>(null);
  const name = () => `change ${props.decision.id}`;

  const close = () => {
    clearDraft(name());
    props.onClose();
  };
  return (
    <div class={form}>
      <div class={label}>Pick the new answer</div>
      <NewAnswer
        decision={props.decision}
        picked={picked()}
        onPick={(choice) => {
          setPicked(choice);
        }}
      />
      <DraftBox
        name={name()}
        label="Why you changed it"
        placeholder="Why the change? The worker reads this."
      />
      <WhatHappens isOver={props.isOver} ticket={props.decision.ticket} />
      <div class={actions}>
        <Button
          class={btnMain}
          disabled={picked() === null}
          onClick={() => {
            void revise(props.decision.id, { choice: picked(), note: draft(name()).trim() }, close);
          }}
        >
          {sendText(picked(), props.isOver, props.decision.ticket)}
        </Button>
        <Button class={btnQuiet} onClick={close}>
          Keep my answer
        </Button>
      </div>
    </div>
  );
}
