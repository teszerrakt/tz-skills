import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { actions, claim } from "./inbox.css";
import { joined } from "./model/status";
import { clearDraft, draft } from "./store/drafts";
import { post } from "./store/live";
import {
  btn,
  btnMain,
  cardForYou,
  DraftBox,
  facts,
  grow,
  Icon,
  inkText,
  mono,
  StatusText,
} from "./ui";
import type { Finding } from "./wire";

function Claim(props: { finding: Finding }): JSX.Element {
  const about = () => {
    const { id, severity, by } = props.finding;
    return joined([id, severity, `found by ${by}`]);
  };
  const word = () => (props.finding.outcome === "held" ? "held after a second look" : "open");
  return (
    <>
      <div class={[facts, mono]}>
        <span class={inkText}>{props.finding.ticket}</span>
        <span>{about()}</span>
        <span class={grow} />
        <StatusText status={{ word: word(), tone: "you" }} icon="alert" />
      </div>
      <div class={claim}>{props.finding.claim}</div>
      <Show when={props.finding.anchor}>
        <div class={mono}>{props.finding.anchor}</div>
      </Show>
    </>
  );
}

/** A finding a reviewer left open on a finished ticket: the user accepts it or sends it back */
export function RulingCard(props: { finding: Finding }): JSX.Element {
  const name = () => `rule ${props.finding.ticket} ${props.finding.run} ${props.finding.id}`;
  async function rule(choice: "accept" | "fix"): Promise<void> {
    const { ticket, id, run } = props.finding;
    const note = draft(name()).trim();
    if (await post("/api/findings/rule", { ticket, id, run, choice, note })) {
      clearDraft(name());
    }
  }
  return (
    <div class={cardForYou}>
      <Claim finding={props.finding} />
      <DraftBox
        name={name()}
        label="Note"
        placeholder="A note for the worker or the follow-up (optional)"
      />
      <div class={actions}>
        <Button
          class={btn}
          onClick={() => {
            void rule("accept");
          }}
        >
          <Icon name="clock" />
          Accept for now
        </Button>
        <Button
          class={btnMain}
          onClick={() => {
            void rule("fix");
          }}
        >
          <Icon name="pencil" />
          Send back to fix
        </Button>
      </div>
      <div class={mono}>
        Accept saves it under Left for later. Send back resumes the worker to fix it.
      </div>
    </div>
  );
}
