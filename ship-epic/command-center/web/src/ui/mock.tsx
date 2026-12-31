import { createSignal, onCleanup } from "solid-js";
import type { JSX } from "@solidjs/web";
import { mock, paper } from "./exhibit.css";
import { MOCK_STYLE } from "./mock-style";

/** A session's HTML in a frame that runs no scripts, so nothing in it can answer for the user */
export function Mock(props: { html: string; name: string }): JSX.Element {
  const [height, setHeight] = createSignal(0);
  let watcher: ResizeObserver | null = null;
  const followHeight = (main: Element) => {
    watcher?.disconnect();
    watcher = new ResizeObserver(() => {
      setHeight(Math.ceil(main.getBoundingClientRect().height));
    });
    watcher.observe(main);
  };
  onCleanup(() => {
    watcher?.disconnect();
  });
  return (
    <div class={paper}>
      <iframe
        class={mock}
        title={props.name}
        sandbox="allow-same-origin"
        srcdoc={`<!doctype html><style>${MOCK_STYLE}</style><main>${props.html}</main>`}
        height={height()}
        onLoad={(event) => {
          const main = event.currentTarget.contentDocument?.querySelector("main");
          if (main !== null && main !== undefined) {
            followHeight(main);
          }
        }}
      />
    </div>
  );
}
