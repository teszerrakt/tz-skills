import { describe, expect, test } from "bun:test";
import { finding, openPr, planned, stateOf } from "./fixture";
import { judgeGroups, openCount, toRule } from "./findings";

const PLAN = [planned("A")];
const DONE = { A: { ticket: "A", stopped: "done" as const } };

describe("findings by judge", () => {
  const thread = {
    id: "T1",
    by: "CodeRabbit",
    author: "",
    url: "",
    severity: "major" as const,
    claim: "",
    anchor: "",
    outcome: "open" as const,
  };
  const findings = [
    finding({ id: "F1", severity: "blocker", outcome: "fixed" }),
    finding({ id: "F2", severity: "minor" }),
    finding({ id: "F3", severity: "major" }),
  ];

  test("judges come before review threads, and open findings first by severity", () => {
    const prs = { A: openPr({ items: [thread] }) };
    const groups = judgeGroups(stateOf(PLAN, { findings, prs, workers: DONE }), "A");
    expect(groups.map((group) => group.by)).toEqual(["spec review", "CodeRabbit"]);
    expect(groups[0]?.findings.map((item) => item.id)).toEqual(["F3", "F2", "F1"]);
    expect(groups[0]?.open).toBe(2);
  });

  test("an active worker is working on its open findings", () => {
    const state = stateOf(PLAN, { findings, workers: { A: { ticket: "A" } } });
    expect(judgeGroups(state, "A")[0]?.findings[0]?.outcome).toBe("working");
    expect(openCount(state, "A")).toBe(2);
  });
});

describe("findings the user rules on", () => {
  const open = [finding({ id: "F1", severity: "note" }), finding({ id: "F2", outcome: "held" })];

  test("come from finished tickets, worst first", () => {
    const state = stateOf(PLAN, { findings: open, workers: DONE });
    expect(toRule(state).map((item) => item.id)).toEqual(["F2", "F1"]);
  });

  test.each([
    ["its worker is active", { workers: { A: { ticket: "A" } } }],
    ["its PR merged", { workers: DONE, prs: { A: { ...openPr(), state: "MERGED" as const } } }],
    ["it was sent back", { workers: DONE, findings: [finding({ fixAsked: "2027-01-01" })] }],
  ])("not when %s", (_, rest) => {
    expect(toRule(stateOf(PLAN, { findings: open, ...rest }))).toEqual([]);
  });
});
