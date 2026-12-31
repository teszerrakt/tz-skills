import { Switch, SwitchThumb } from "@ui-sdk/solid/switch";
import type { JSX } from "@solidjs/web";
import { settingName } from "./header.css";
import { popups, popupsText, thumb, track } from "./header-popups.css";
import { post } from "./store/live";
import { small } from "./ui";

/** Whether questions also pop up at the corner of the screen */
export function PopupsSwitch(props: { isOn: boolean }): JSX.Element {
  return (
    <label class={popups}>
      <span class={popupsText}>
        <div class={settingName}>Pop-ups</div>
        <div class={small}>
          {props.isOn
            ? "Questions also pop up at the corner of the screen."
            : "Questions wait on this page only."}
        </div>
      </span>
      <Switch
        class={track}
        checked={props.isOn}
        onCheckedChange={(isOn) => {
          void post("/api/settings", { toasts: isOn });
        }}
      >
        <SwitchThumb class={thumb} />
      </Switch>
    </label>
  );
}
