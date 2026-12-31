import { createSignal, untrack } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import { Textarea } from "@ui-sdk/solid/textarea";
import type { JSX } from "@solidjs/web";
import { profilesText, setting, settingName } from "./header.css";
import { post } from "./store/live";
import { btn, small, textBox } from "./ui";

const LINES = 3;

function foldersIn(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** Filled when it opens only, so an update from the server never replaces what is being typed */
export function ProfilesForm(props: { initial: string; onSaved: () => void }): JSX.Element {
  const [folders, setFolders] = createSignal(untrack(() => props.initial));
  async function save(): Promise<void> {
    if (await post("/api/settings", { profiles: foldersIn(folders()) })) {
      props.onSaved();
    }
  }
  return (
    <div class={setting}>
      <div>
        <div class={settingName}>Claude profiles</div>
        <div class={small}>
          The config folders to read sessions from, one per line. Empty reads only the profile this
          page&apos;s server started under.
        </div>
      </div>
      <Textarea
        class={[textBox, profilesText]}
        rows={LINES}
        spellcheck={false}
        placeholder={"~/.claude\n~/.claude-work"}
        aria-label="Profile folders, one per line"
        value={folders()}
        onValueChange={(text) => {
          setFolders(text);
        }}
      />
      <Button
        class={btn}
        onClick={() => {
          void save();
        }}
      >
        Save profiles
      </Button>
    </div>
  );
}
