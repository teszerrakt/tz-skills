import { Textarea } from "@ui-sdk/solid/textarea";
import type { JSX } from "@solidjs/web";
import { draft, setDraft } from "../store/drafts";
import { textBox } from "./controls.css";

/** A text box whose words survive switching tabs, kept under a name until they are sent */
export function DraftBox(props: {
  name: string;
  label: string;
  placeholder: string;
  onSubmit?: () => void;
}): JSX.Element {
  return (
    <Textarea
      class={textBox}
      rows={1}
      aria-label={props.label}
      placeholder={props.placeholder}
      value={draft(props.name)}
      onValueChange={(words) => {
        setDraft(props.name, words);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
          props.onSubmit?.();
        }
      }}
    />
  );
}
