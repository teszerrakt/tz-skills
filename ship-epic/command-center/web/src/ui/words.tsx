import { For, Match, Switch } from "solid-js";
import type { JSX } from "@solidjs/web";
import { pieces } from "../model/questions";
import type { Piece } from "../model/questions";
import { codeText } from "./looks.css";

function Word(props: { piece: Piece }): JSX.Element {
  return (
    <Switch fallback={props.piece.text}>
      <Match when={props.piece.kind === "code"}>
        <code class={codeText}>{props.piece.text}</code>
      </Match>
      <Match when={props.piece.kind === "bold"}>
        <b>{props.piece.text}</b>
      </Match>
      <Match when={props.piece.kind === "link"}>
        <a href={props.piece.url} target="_blank" rel="noopener">
          {props.piece.text}
        </a>
      </Match>
    </Switch>
  );
}

/** A card's text with its `code`, **bold** and [link](url) marks drawn */
export function Words(props: { text: string }): JSX.Element {
  return <For each={pieces(props.text)}>{(piece) => <Word piece={piece} />}</For>;
}
