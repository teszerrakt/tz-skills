import { Switch, SwitchThumb } from "@ui-sdk/solid/switch";
import type { JSX } from "@solidjs/web";
import { popups, thumb, track } from "./header.css";
import { post } from "./store/live";

/** Whether questions also pop up at the corner of the screen */
export function PopupsSwitch(props: { isOn: boolean }): JSX.Element {
  const title = () =>
    props.isOn
      ? "Questions also pop up at the corner of the screen. Click to stop them."
      : "Questions wait here only. Click to pop them up again.";
  return (
    <label class={popups} title={title()}>
      <Switch
        class={track}
        checked={props.isOn}
        onCheckedChange={(isOn) => {
          void post("/api/settings", { toasts: isOn });
        }}
      >
        <SwitchThumb class={thumb} />
      </Switch>
      Pop-ups
    </label>
  );
}
