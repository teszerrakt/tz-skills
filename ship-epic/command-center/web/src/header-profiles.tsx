import { createSignal, Show, untrack } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/solid/popover";
import { Textarea } from "@ui-sdk/solid/textarea";
import type { JSX } from "@solidjs/web";
import { menuButton, profilesBox, profilesText } from "./header.css";
import { post } from "./store/live";
import { btnMain, Icon, summary, textBox } from "./ui";

const LINES = 3;
const OFFSET = 6;

function foldersIn(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

/** Filled when it opens only, so an update from the server never replaces what is being typed */
function ProfilesForm(props: { initial: string; onSaved: () => void }): JSX.Element {
  const [folders, setFolders] = createSignal(untrack(() => props.initial));
  async function save(): Promise<void> {
    if (await post("/api/settings", { profiles: foldersIn(folders()) })) {
      props.onSaved();
    }
  }
  return (
    <>
      <div class={summary}>
        Claude config folders to read sessions from, one per line. Leave it empty to read only the
        profile this page&apos;s server started under.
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
        class={btnMain}
        onClick={() => {
          void save();
        }}
      >
        Save
      </Button>
    </>
  );
}

/** The Claude config folders that sessions are read from */
export function ProfilesMenu(props: { profiles: string[] }): JSX.Element {
  const [isOpen, setOpen] = createSignal(false);
  const title = () =>
    props.profiles.length > 0
      ? `Sessions are read from: ${props.profiles.join(", ")}`
      : "Sessions are read from one Claude profile. Click to add more.";
  return (
    <Popover
      open={isOpen()}
      onOpenChange={(open) => {
        setOpen(open);
      }}
    >
      <PopoverTrigger class={menuButton} title={title()}>
        <Icon name="user" />
        {props.profiles.length > 0 ? `Profiles · ${props.profiles.length}` : "Profiles"}
        <Icon name="down" />
      </PopoverTrigger>
      <PopoverContent
        class={profilesBox}
        align="end"
        sideOffset={OFFSET}
        aria-label="Claude profiles"
      >
        <Show when={isOpen()}>
          <ProfilesForm
            initial={props.profiles.join("\n")}
            onSaved={() => {
              setOpen(false);
            }}
          />
        </Show>
      </PopoverContent>
    </Popover>
  );
}
