import { For } from "solid-js";
import { Radio, RadioGroup } from "@ui-sdk/solid/radio";
import type { JSX } from "@solidjs/web";
import { setting, settingName, theme, themes } from "./header.css";
import { post } from "./store/live";
import { PickIcon } from "./ui";
import type { PickName } from "./ui";
import type { Theme } from "./wire";

const THEMES: { value: Theme; name: string; icon: PickName }[] = [
  { value: "system", name: "System", icon: "monitor" },
  { value: "light", name: "Light", icon: "sun" },
  { value: "dark", name: "Dark", icon: "moon" },
];

/** Whether this page and the pop-ups are light, dark, or follow the device */
export function ThemePicker(props: { value: Theme }): JSX.Element {
  return (
    <div class={setting}>
      <div class={settingName}>Appearance</div>
      <RadioGroup
        class={themes}
        aria-label="Appearance"
        value={props.value}
        onValueChange={(next) => {
          void post("/api/settings", { theme: next });
        }}
      >
        <For each={THEMES}>
          {(one) => (
            <Radio value={one.value} class={theme}>
              <PickIcon name={one.icon} size="large" />
              {one.name}
            </Radio>
          )}
        </For>
      </RadioGroup>
    </div>
  );
}
