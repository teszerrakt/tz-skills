import { For, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import {
  finding as findingLook,
  findingAbout,
  findingId,
  findingText,
  judge,
  judgeName,
  outcome,
  severity,
} from "./findings.css";
import { judgeGroups } from "./model/findings";
import type { JudgeGroup, ShownFinding } from "./model/findings";
import { joined } from "./model/status";
import type { Status } from "./model/status";
import { badge, idText, link, mono, small, StatusText, tile } from "./ui";
import type { State } from "./wire";

const OUTCOME: Record<ShownFinding["outcome"], Status> = {
  sentback: { word: "sent back to fix", tone: "run" },
  accepted: { word: "accepted for now", tone: "wait" },
  working: { word: "being worked on", tone: "run" },
  open: { word: "open", tone: "you", mark: "alert" },
  fixed: { word: "fixed", tone: "ok" },
  refused: { word: "not fixed, with a reason", tone: "wait", mark: "dash" },
  withdrawn: { word: "withdrawn", tone: "wait", mark: "dash" },
  held: { word: "still open after a second look", tone: "bad" },
};

const SEVERITY: Record<ShownFinding["severity"], string> = {
  blocker: badge.bad,
  major: badge.you,
  minor: badge.plain,
  note: badge.plain,
};

/** The element a story scrolls to for one judge's findings */
export function judgeId(ticket: string, by: string): string {
  return `j-${ticket}-${by.replaceAll(/[^a-z0-9]+/giu, "-")}`;
}

function FindingRow(props: { finding: ShownFinding }): JSX.Element {
  const about = () => {
    const { finder, by, past } = props.finding;
    return joined([
      // The group is already named after its judge
      finder !== "" && finder !== by && `found by ${finder}`,
      past.length > 0 && `was ${past.join(" → ")}`,
    ]);
  };
  return (
    <div class={findingLook}>
      <span class={[idText, findingId]}>{props.finding.id}</span>
      <span class={[severity, SEVERITY[props.finding.severity]]}>{props.finding.severity}</span>
      <div class={findingText}>
        <div>{props.finding.claim}</div>
        <div class={[small, findingAbout]}>
          <Show when={props.finding.anchor}>
            <span class={mono}>{props.finding.anchor}</span>
            {about() === "" ? "" : " · "}
          </Show>
          {about()}
          <Show when={props.finding.url}>
            {" · "}
            <a class={link} href={props.finding.url} target="_blank" rel="noopener">
              open thread
            </a>
          </Show>
        </div>
      </div>
      <span class={outcome}>
        <StatusText status={OUTCOME[props.finding.outcome]} />
      </span>
    </div>
  );
}

function JudgeHead(props: { group: JudgeGroup }): JSX.Element {
  return (
    <div class={judge}>
      <span class={judgeName}>{props.group.by}</span>
      <Show when={props.group.verdict}>
        <span class={mono}>{props.group.verdict}</span>
      </Show>
      <Show when={props.group.open > 0}>
        <StatusText status={{ word: `${props.group.open} open`, tone: "you", mark: "alert" }} />
      </Show>
      <Show when={props.group.open === 0 && props.group.findings.length > 0}>
        <StatusText status={{ word: "all closed", tone: "ok" }} />
      </Show>
    </div>
  );
}

/** One ticket's findings, one group per judge */
export function JudgeGroups(props: { state: State; ticket: string }): JSX.Element {
  return (
    <For each={judgeGroups(props.state, props.ticket)} keyed={(group) => group.by}>
      {(group) => (
        <div class={tile} id={judgeId(props.ticket, group().by)}>
          <JudgeHead group={group()} />
          <For each={group().findings} keyed={(finding) => finding.id}>
            {(finding) => <FindingRow finding={finding()} />}
          </For>
        </div>
      )}
    </For>
  );
}
