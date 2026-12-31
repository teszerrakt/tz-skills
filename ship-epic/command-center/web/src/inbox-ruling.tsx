import { Show } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import { actions, anchor, claim, ruling } from "./inbox.css";
import { joined } from "./model/status";
import { clearDraft, draft } from "./store/drafts";
import { post } from "./store/live";
import {
  badge,
  btn,
  btnSoft,
  cardForYou,
  DraftBox,
  facts,
  idText,
  inkText,
  Mark,
  mono,
  small,
} from "./ui";
import type { Finding } from "./wire";

function Claim(props: { finding: Finding }): JSX.Element {
  const about = () => {
    const { id, severity, by } = props.finding;
    return joined([`${id}, ${severity}`, `found by ${by}`]);
  };
  const word = () => (props.finding.outcome === "held" ? "held after a second look" : "open");
  return (
    <>
      <div class={[facts, small]}>
        <span class={badge.you}>
          <Mark name="alert" size="text" />
          {word()}
        </span>
        <span class={[idText, inkText]}>{props.finding.ticket}</span>
        <span>{about()}</span>
      </div>
      <div>
        <h3 class={claim}>{props.finding.claim}</h3>
        <Show when={props.finding.anchor}>
          <div class={[mono, anchor]}>{props.finding.anchor}</div>
        </Show>
      </div>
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
      <div class={ruling}>
        <DraftBox name={name()} label="Note" placeholder="A note to go with it (optional)" />
        <div class={actions}>
          <Button
            class={btn}
            onClick={() => {
              void rule("accept");
            }}
          >
            Accept for now
          </Button>
          <Button
            class={btnSoft}
            onClick={() => {
              void rule("fix");
            }}
          >
            Send back to fix
          </Button>
        </div>
      </div>
      <div class={small}>
        Accept saves it under Left for later. Send back resumes the worker to fix it.
      </div>
    </div>
  );
}
