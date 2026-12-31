import { createEffect, onSettled, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { columns, left, middle, page, right } from "./app.css";
import { Header } from "./header";
import { Middle } from "./middle";
import { RunPanel } from "./run-panel";
import { follow } from "./store/live";
import { followAddress, keepTime, past, shown } from "./store/view";
import { setFavicon, windowTitle } from "./window";
import { WorkersPanel } from "./workers-panel";

/** Follows the server and the address for as long as the page is open */
function useServer(): void {
  onSettled(() => {
    const stopFollowing = follow(followAddress);
    const stopTime = keepTime();
    addEventListener("hashchange", followAddress);
    return () => {
      stopFollowing();
      stopTime();
      removeEventListener("hashchange", followAddress);
    };
  });
}

/** The tab in the browser says how many questions wait */
function useWindow(): void {
  createEffect(
    () => {
      const state = shown();
      const waiting = state?.questions.filter((question) => question.answer === null).length ?? 0;
      return { waiting, run: state?.run ?? null, isPast: past() !== null };
    },
    ({ waiting, run, isPast }) => {
      document.title = windowTitle(waiting, run, isPast);
      setFavicon(waiting > 0);
    },
  );
}

export function App(): JSX.Element {
  useServer();
  useWindow();
  return (
    <div class={page}>
      <Header />
      <Show when={shown()}>
        {(state) => (
          <div class={columns}>
            <aside class={left}>
              <RunPanel state={state()} />
            </aside>
            <main class={middle}>
              <Middle state={state()} />
            </main>
            <aside class={right}>
              <WorkersPanel state={state()} />
            </aside>
          </div>
        )}
      </Show>
    </div>
  );
}
