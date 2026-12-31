import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { grid, sourceHead, sourceNote, sources, wide } from "./inbox-sources.css";
import { ExhibitBody, flush, label, mono, OutLink, small, tile, Words } from "./ui";
import type { Question, Source } from "./wire";

function Where(props: { from: string }): JSX.Element {
  return (
    <Show when={/^https?:/u.test(props.from)} fallback={<span class={mono}>{props.from}</span>}>
      <OutLink href={props.from} icon="link">
        {props.from.includes("figma.com/") ? "Figma" : "Open"}
      </OutLink>
    </Show>
  );
}

function SourceBox(props: { source: Source }): JSX.Element {
  return (
    <figure class={[tile, { [wide]: props.source.wide === true }]}>
      <figcaption class={sourceHead}>
        <b>{props.source.title}</b>
        <Where from={props.source.from} />
      </figcaption>
      <Show when={props.source.note}>
        {(text) => (
          <div class={[small, sourceNote]}>
            <Words text={text()} />
          </div>
        )}
      </Show>
      <div class={flush}>
        <ExhibitBody exhibit={props.source} name={props.source.title} />
      </div>
    </figure>
  );
}

/** Everything the question turns on: each source that disagrees, then the rest of its context */
export function QuestionSources(props: { question: Question }): JSX.Element {
  return (
    <>
      <Show when={props.question.sources.length > 0}>
        <div class={sources}>
          <h3 class={label}>{props.question.disagree ? "What disagrees" : "What we have"}</h3>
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
