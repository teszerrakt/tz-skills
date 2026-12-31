import { For, Match, Switch } from "solid-js";
import type { JSX } from "@solidjs/web";
import type { Exhibit } from "../wire";
import {
  added,
  block,
  cell,
  head,
  paper,
  picture,
  quote,
  removed,
  scroll,
  table,
} from "./exhibit.css";
import { Mock } from "./mock";
import { Words } from "./words";

function lineLook(line: string): string | undefined {
  if (line.startsWith("+")) {
    return added;
  }
  return line.startsWith("-") ? removed : undefined;
}

function Diff(props: { text: string }): JSX.Element {
  return (
    <pre class={block}>
      <For each={props.text.split("\n")}>
        {(line) => <span class={lineLook(line)}>{`${line}\n`}</span>}
      </For>
    </pre>
  );
}

/** Rows, the first one the header */
function Table(props: { rows: string[][] }): JSX.Element {
  return (
    <div class={scroll}>
      <table class={table}>
        <thead>
          <tr>
            <For each={props.rows[0]}>
              {(text) => (
                <th class={head}>
                  <Words text={text} />
                </th>
              )}
            </For>
          </tr>
        </thead>
        <tbody>
          <For each={props.rows.slice(1)}>
            {(row) => (
              <tr>
                <For each={row}>
                  {(text) => (
                    <td class={cell}>
                      <Words text={text} />
                    </td>
                  )}
                </For>
              </tr>
            )}
          </For>
        </tbody>
      </table>
    </div>
  );
}

/** A picture opens at its full size: a crop beside two others is small */
function Picture(props: { address: string; alt: string }): JSX.Element {
  return (
    <a class={paper} href={props.address} target="_blank" rel="noopener">
      <img class={picture} src={props.address} alt={props.alt} />
    </a>
  );
}

/** Whatever a source, an option or a card's context shows */
export function ExhibitBody(props: { exhibit: Exhibit; name: string }): JSX.Element {
  return (
    <Switch>
      <Match when={props.exhibit.image}>
        {(address) => <Picture address={address()} alt={props.name} />}
      </Match>
      <Match when={props.exhibit.quote}>
        {(text) => (
          <blockquote class={quote}>
            <Words text={text()} />
          </blockquote>
        )}
      </Match>
      <Match when={props.exhibit.code}>{(text) => <pre class={block}>{text()}</pre>}</Match>
      <Match when={props.exhibit.diff}>{(text) => <Diff text={text()} />}</Match>
      <Match when={props.exhibit.json !== undefined}>
        <pre class={block}>{JSON.stringify(props.exhibit.json, null, 2)}</pre>
      </Match>
      <Match when={props.exhibit.table}>{(rows) => <Table rows={rows()} />}</Match>
      <Match when={props.exhibit.html}>{(html) => <Mock html={html()} name={props.name} />}</Match>
    </Switch>
  );
}
