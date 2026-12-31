import { createSignal } from "solid-js";
import { Button } from "@ui-sdk/solid/button";
import type { JSX } from "@solidjs/web";
import type { Session } from "../wire";
import { command as commandLook, copy as copyLook, line } from "./attach-line.css";
import { Icon } from "./icons";
import { btnInline } from "./controls.css";
import { mono } from "./looks.css";
import { withIcon } from "./states.css";

/** The command that attaches to a session, with a button to copy it */
export function AttachLine(props: { session: Session }): JSX.Element {
  const [copied, setCopied] = createSignal("copy");
  const command = () => {
    const { id, profile } = props.session;
    const folder = profile === "" ? "" : `CLAUDE_CONFIG_DIR=${profile} `;
    return `${folder}claude attach ${id}`;
  };
  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(command());
      setCopied("copied");
    } catch {
      setCopied("copy failed");
    }
  }
  const title = () => {
    const { cwd, id, sessionId } = props.session;
    const place = cwd === "" ? "" : ` in ${cwd}`;
    return `session ${sessionId === "" ? id : sessionId}${place}`;
  };
  return (
    <div class={[mono, withIcon, line]} title={title()}>
      <Icon name="terminal" size="small" />
      <span class={commandLook}>{command()}</span>
      <Button class={[btnInline, copyLook]} onClick={copy}>
        {copied()}
      </Button>
    </div>
  );
}
