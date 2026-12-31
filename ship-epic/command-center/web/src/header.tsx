import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import { brand, divider, header, place, placePart } from "./header.css";
import { PopupsSwitch } from "./header-popups";
import { ProfilesMenu } from "./header-profiles";
import { RunMenu } from "./header-runs";
import type { Status } from "./model/status";
import { connection, live } from "./store/live";
import type { Connection } from "./store/live";
import { past, shown } from "./store/view";
import { badge, grow, Icon, StatusText } from "./ui";

const CONNECTION: Record<Connection, Status> = {
  connecting: { word: "connecting", tone: "wait" },
  connected: { word: "connected", tone: "ok" },
  lost: { word: "not connected", tone: "bad" },
};

/** The machine and the user, which the orchestrator writes as "machine · user" */
function Place(props: { where: string }): JSX.Element {
  return (
    <span class={place}>
      <For each={props.where.split("·")} keyed={false}>
        {(part, index) => (
          <span class={placePart}>
            <Icon name={index === 0 ? "monitor" : "user"} size="label" />
            {part().trim()}
          </span>
        )}
      </For>
    </span>
  );
}

// A past run changes no more, so what steers the live one steps aside
const steered = () => (past() === null ? live() : undefined);
const where = () => shown()?.run?.where ?? "";

export function Header(): JSX.Element {
  return (
    <header class={header}>
      <span class={brand}>SHIP</span>
      <span class={divider} />
      <RunMenu />
      <Show when={shown()?.run?.afk}>
        <span class={badge.you} title="Unattended run: the orchestrator decides what can be undone">
          AFK
        </span>
      </Show>
      <span class={grow} />
      <Show when={steered()}>
        {(state) => (
          <>
            <PopupsSwitch isOn={state().toasts} />
            <ProfilesMenu profiles={state().profiles} />
          </>
        )}
      </Show>
      <Show when={where() !== ""}>
        <Place where={where()} />
      </Show>
      <StatusText
        status={CONNECTION[connection()]}
        icon={connection() === "connecting" ? "clock" : undefined}
      />
    </header>
  );
}
