import { createEffect, onSettled, Show } from "solid-js";
import { Tabs } from "@ui-sdk/solid/tabs";
import type { JSX } from "@solidjs/web";
import { page } from "./app.css";
import { Columns } from "./app-columns";
import { Header } from "./header";
import { follow, live } from "./store/live";
import {
  followAddress,
  followWidth,
  keepTime,
  openTicket,
  past,
  shown,
  showTab,
  tab,
  waiting,
} from "./store/view";
import { followDevice, setFavicon, setTheme, windowTitle } from "./window";

/** Follows the server, the address and the window for as long as the page is open */
function useServer(): void {
  onSettled(() => {
    const stops = [follow(followAddress), keepTime(), followWidth(), followDevice()];
    addEventListener("hashchange", followAddress);
    return () => {
      for (const stop of stops) {
        stop();
      }
      removeEventListener("hashchange", followAddress);
    };
  });
}

/** The tab in the browser says how many questions wait */
function useWindow(): void {
  createEffect(
    () => {
      const run = shown()?.run ?? null;
      return { run, count: waiting(), isPast: past() !== null };
    },
    ({ run, count, isPast }) => {
      document.title = windowTitle(count, run, isPast);
      setFavicon(count > 0);
    },
  );
}

function useTheme(): void {
  createEffect(
    () => live()?.theme,
    (theme) => {
      if (theme !== undefined) {
        setTheme(theme);
      }
    },
  );
}

export function App(): JSX.Element {
  useServer();
  useWindow();
  useTheme();
  return (
    <Tabs
      class={page}
      value={openTicket() === "" ? tab() : null}
      onValueChange={(next) => {
        if (next !== null) {
          showTab(next);
        }
      }}
    >
      <Header />
      <Show when={shown()}>{(state) => <Columns state={state()} />}</Show>
    </Tabs>
  );
}
