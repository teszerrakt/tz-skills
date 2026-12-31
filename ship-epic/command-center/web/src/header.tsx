import { Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { brand, connected, connection as connectionLook, end, header, start } from "./header.css";
import { RunMenu } from "./header-runs";
import { SettingsMenu } from "./header-settings";
import { TabButtons } from "./middle-tabs";
import type { Status } from "./model/status";
import { connection, live } from "./store/live";
import type { Connection } from "./store/live";
import { past, shown } from "./store/view";
import { badge, Boat, StatusText } from "./ui";

const CONNECTION: Record<Connection, Status> = {
  connecting: { word: "connecting", tone: "wait" },
  connected: { word: "connected", tone: "ok" },
  lost: { word: "not connected", tone: "bad" },
};

// A past run changes no more, so what steers the live one steps aside
const steered = () => (past() === null ? live() : undefined);

/** Over the page: which run, what to look at, and how the page behaves */
export function Header(): JSX.Element {
  return (
    <header class={header}>
      <div class={start}>
        <span class={brand}>
          <Boat size={26} />
          SHIP
        </span>
        <RunMenu />
      </div>
      <Show when={shown()}>{(state) => <TabButtons state={state()} />}</Show>
      <div class={end}>
        <Show when={shown()?.run?.afk}>
          <span
            class={badge.plain}
            title="Unattended run: the orchestrator decides what can be undone"
          >
            AFK
          </span>
        </Show>
        <span
          class={[connectionLook, { [connected]: connection() === "connected" }]}
          title={CONNECTION[connection()].word}
        >
          <StatusText
            status={CONNECTION[connection()]}
            icon={connection() === "connecting" ? "clock" : undefined}
          />
        </span>
        <Show when={steered()}>{(state) => <SettingsMenu state={state()} />}</Show>
      </div>
    </header>
  );
}
