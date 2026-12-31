import { createSignal, Show } from "solid-js";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/solid/popover";
import type { JSX } from "@solidjs/web";
import { menuButton, settingsBox, wideOnly } from "./header.css";
import { PopupsSwitch } from "./header-popups";
import { ProfilesForm } from "./header-profiles";
import { ThemePicker } from "./header-theme";
import { Icon } from "./ui";
import type { State } from "./wire";

const OFFSET = 8;

/** The look of the page, the pop-ups, and the Claude profiles sessions are read from */
export function SettingsMenu(props: { state: State }): JSX.Element {
  const [isOpen, setOpen] = createSignal(false);
  return (
    <Popover
      open={isOpen()}
      onOpenChange={(open) => {
        setOpen(open);
      }}
    >
      <PopoverTrigger class={menuButton} aria-label="Settings">
        <Icon name="gear" size="large" />
        <span class={wideOnly}>{props.state.toasts ? "Settings" : "Settings · pop-ups off"}</span>
      </PopoverTrigger>
      <PopoverContent class={settingsBox} align="end" sideOffset={OFFSET} aria-label="Settings">
        <Show when={isOpen()}>
          <ThemePicker value={props.state.theme} />
          <PopupsSwitch isOn={props.state.toasts} />
          <ProfilesForm
            initial={props.state.profiles.join("\n")}
            onSaved={() => {
              setOpen(false);
            }}
          />
        </Show>
      </PopoverContent>
    </Popover>
  );
}
