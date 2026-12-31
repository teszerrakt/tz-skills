import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { QuestionSources } from "./inbox-sources";
import { because, question as questionText } from "./inbox.css";
import { letter } from "./model/questions";
import { ago, clock } from "./model/time";
import { now, tickets } from "./store/view";
import { facts, grow, Icon, inkText, mono, toneText, Words } from "./ui";
import { ORCHESTRATOR_TICKET } from "./wire";
import type { Question } from "./wire";

/** Who asks, about which ticket, and since when */
export function QuestionTop(props: { question: Question }): JSX.Element {
  const isRun = () => props.question.ticket === ORCHESTRATOR_TICKET;
  const title = () => tickets().find((ticket) => ticket.id === props.question.ticket)?.title;
  return (
    <div class={[facts, mono]}>
      <span class={props.question.passed === null ? toneText.you : toneText.wait}>
        <Icon name={props.question.passed === null ? "ask" : "pause"} size="large" />
      </span>
      <span class={inkText}>{isRun() ? "Orchestrator" : props.question.ticket}</span>
      <span>{title()}</span>
      <span class={grow} />
      <Show when={props.question.passed}>
        {(passed) => (
          <span class={inkText}>
            with the {passed().to} since {clock(passed().at)}
          </span>
        )}
      </Show>
      <span>
        asked {clock(props.question.askedAt)} · waiting {ago(props.question.askedAt, now())}
      </span>
    </div>
  );
}

/** The question, why it is open, and everything it turns on */
export function Asked(props: { question: Question }): JSX.Element {
  return (
    <>
      <div>
        <div class={questionText}>{props.question.question}</div>
        <Words text={props.question.why} />
      </div>
      <QuestionSources question={props.question} />
    </>
  );
}

/** Why the asker would pick what it recommends, or on an older question, why it asks */
export function Because(props: { question: Question }): JSX.Element {
  const isCard = () => props.question.why !== "";
  return (
    <div class={because}>
      {isCard() ? `✨ ${letter(props.question.recommended)} because ` : "Asked because: "}
      <Words text={props.question.because} />
    </div>
  );
}
