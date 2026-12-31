import { createRoot, createSignal } from "solid-js";

const [drafts, setDrafts] = createRoot(() => createSignal<ReadonlyMap<string, string>>(new Map()));

/** What is typed but not sent yet, by the name of its text box */
export function draft(name: string): string {
  return drafts().get(name) ?? "";
}

export function setDraft(name: string, words: string): void {
  setDrafts((before) => new Map(before).set(name, words));
}

export function clearDraft(name: string): void {
  setDraft(name, "");
}
