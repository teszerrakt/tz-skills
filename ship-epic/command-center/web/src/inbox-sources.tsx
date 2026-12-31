import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { grid, note, source, wide } from "./inbox-sources.css";
import { ExhibitBody, label, mono, OutLink, stack, Words } from "./ui";
import type { Question, Source } from "./wire";

function Where(props: { from: string }): JSX.Element {
  return (
    <Show when={/^https?:/u.test(props.from)} fallback={<span class={mono}>{props.from}</span>}>
      <OutLink href={props.from}>{props.from.includes("figma.com/") ? "Figma" : "Open"}</OutLink>
    </Show>
  );
}

function SourceBox(props: { source: Source }): JSX.Element {
  return (
    <figure class={[source, { [wide]: props.source.wide === true }]}>
      <figcaption>
        <b>{props.source.title}</b> · <Where from={props.source.from} />
      </figcaption>
      <ExhibitBody exhibit={props.source} name={props.source.title} />
      <Show when={props.source.note}>
        {(text) => (
          <div class={note}>
            <Words text={text()} />
          </div>
        )}
      </Show>
    </figure>
  );
}

/** Everything the question turns on: each source that disagrees, then the rest of its context */
export function QuestionSources(props: { question: Question }): JSX.Element {
  return (
    <>
      <Show when={props.question.sources.length > 0}>
        <div class={stack}>
          <div class={label}>{props.question.disagree ? "What disagrees" : "What we have"}</div>
          <div class={grid}>
            <For each={props.question.sources}>{(item) => <SourceBox source={item} />}</For>
          </div>
        </div>
      </Show>
      <For each={props.question.context}>
        {(item) => <ExhibitBody exhibit={item} name={props.question.question} />}
      </For>
    </>
  );
}
